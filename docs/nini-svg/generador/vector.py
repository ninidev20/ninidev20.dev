"""Herramientas de vectorización para generar nini.svg (ver generar.py).

- Máscaras a 4x con operaciones morfológicas exactas (transformada de distancia).
- Trazado con potrace (potracer) y reajuste de curvas Bézier con el algoritmo
  de Schneider (Graphics Gems, 1990) para quitar el ruido del PNG y ahorrar bytes.
- Ajuste de degradados lineales por mínimos cuadrados.
"""
import numpy as np, cv2, potrace
from skimage.morphology import remove_small_holes

S = 4  # factor de sobremuestreo para trazar con precisión subpíxel


# ---------------------------------------------------------------- máscaras
def dil(m, r):
    """Dilata una máscara booleana un radio r (en píxeles de su propia rejilla)."""
    if r <= 0:
        return m.copy()
    d = cv2.distanceTransform((~m).astype(np.uint8), cv2.DIST_L2, cv2.DIST_MASK_PRECISE)
    return d <= r


def ero(m, r):
    if r <= 0:
        return m.copy()
    d = cv2.distanceTransform(m.astype(np.uint8), cv2.DIST_L2, cv2.DIST_MASK_PRECISE)
    return d > r


def up_nearest(m1):
    return np.repeat(np.repeat(m1, S, 0), S, 1)


def to1x(m4, n):
    """Píxeles 1x completamente cubiertos por la máscara 4x."""
    return cv2.resize(m4.astype(np.float32), (n, n), interpolation=cv2.INTER_AREA) > 0.999


def ellipse_mask(shape, e):
    """Elipse en coordenadas 1x ((cx,cy),(ancho,alto),ángulo) rasterizada a 4x."""
    (cx, cy), (w, h), ang = e
    yy, xx = np.mgrid[0:shape[0], 0:shape[1]].astype(np.float32)
    x = (xx + 0.5) / S - cx
    y = (yy + 0.5) / S - cy
    t = np.deg2rad(ang)
    u = x * np.cos(t) + y * np.sin(t)
    v = -x * np.sin(t) + y * np.cos(t)
    return (u / (w / 2)) ** 2 + (v / (h / 2)) ** 2 <= 1.0


# ---------------------------------------------------------------- números y paths
def fmt(v):
    s = '%.1f' % v
    if s.endswith('.0'):
        s = s[:-2]
    if s.startswith('0.'):
        s = s[1:]
    elif s.startswith('-0.'):
        s = '-' + s[2:]
    return '0' if s == '-0' else s


def serialize(cmds):
    out = ''
    prevcmd = prevtok = None
    for cmd, nums in cmds:
        if cmd != prevcmd or cmd in 'Mz':
            out += cmd
            prevtok = None
        for s in (fmt(n) for n in nums):
            if prevtok is None or s.startswith('-') or (s.startswith('.') and '.' in prevtok):
                out += s
            else:
                out += ' ' + s
            prevtok = s
        prevcmd = cmd
    return out


def cross2(a, b):
    return a[..., 0] * b[..., 1] - a[..., 1] * b[..., 0]


# ---------------------------------------------------------------- Schneider
def bez(c, t):
    t = t[:, None]
    mt = 1 - t
    return mt ** 3 * c[0] + 3 * mt ** 2 * t * c[1] + 3 * mt * t ** 2 * c[2] + t ** 3 * c[3]


def _bez1(c, t):
    t = t[:, None]
    mt = 1 - t
    return 3 * mt ** 2 * (c[1] - c[0]) + 6 * mt * t * (c[2] - c[1]) + 3 * t ** 2 * (c[3] - c[2])


def _bez2(c, t):
    t = t[:, None]
    return 6 * (1 - t) * (c[2] - 2 * c[1] + c[0]) + 6 * t * (c[3] - 2 * c[2] + c[1])


def _unit(v):
    n = np.linalg.norm(v)
    return v / n if n > 1e-12 else v


def _chord(p):
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    return d / d[-1] if d[-1] > 0 else np.linspace(0, 1, len(p))


def _gen(p, u, t1, t2):
    a, b = p[0], p[-1]
    A1 = t1 * (3 * (1 - u) ** 2 * u)[:, None]
    A2 = t2 * (3 * (1 - u) * u ** 2)[:, None]
    C = np.array([[(A1 * A1).sum(), (A1 * A2).sum()], [(A1 * A2).sum(), (A2 * A2).sum()]])
    tmp = p - bez(np.array([a, a, b, b]), u)
    X = np.array([(A1 * tmp).sum(), (A2 * tmp).sum()])
    det = C[0, 0] * C[1, 1] - C[0, 1] ** 2
    a1 = a2 = 0
    if abs(det) > 1e-12:
        a1 = (X[0] * C[1, 1] - C[0, 1] * X[1]) / det
        a2 = (C[0, 0] * X[1] - X[0] * C[1, 0]) / det
    seg = np.linalg.norm(b - a)
    if a1 < 1e-6 * seg or a2 < 1e-6 * seg:
        a1 = a2 = seg / 3
    return np.array([a, a + t1 * a1, b + t2 * a2, b])


def _reparam(c, p, u):
    d = bez(c, u) - p
    d1 = _bez1(c, u)
    d2 = _bez2(c, u)
    num = (d * d1).sum(1)
    den = (d1 * d1).sum(1) + (d * d2).sum(1)
    with np.errstate(divide='ignore', invalid='ignore'):
        nu = np.where(np.abs(den) > 1e-12, u - num / den, u)
    return np.clip(nu, 0, 1)


def _fit(p, t1, t2, err2, out, depth=0):
    if len(p) == 2:
        d = np.linalg.norm(p[1] - p[0]) / 3
        out.append(np.array([p[0], p[0] + t1 * d, p[1] + t2 * d, p[1]]))
        return
    u = _chord(p)
    c = _gen(p, u, t1, t2)
    e = ((bez(c, u) - p) ** 2).sum(1)
    if e.max() < err2:
        out.append(c)
        return
    if e.max() < err2 * 16:
        for _ in range(20):
            u = _reparam(c, p, u)
            c = _gen(p, u, t1, t2)
            e = ((bez(c, u) - p) ** 2).sum(1)
            if e.max() < err2:
                out.append(c)
                return
    if depth > 40:
        out.append(c)
        return
    k = min(max(int(np.argmax(e)), 1), len(p) - 2)
    tc = _unit(p[k - 1] - p[k + 1])
    _fit(p[:k + 1], t1, tc, err2, out, depth + 1)
    _fit(p[k:], -tc, t2, err2, out, depth + 1)


def fit_open(p, tol):
    k = min(3, len(p) - 1)
    out = []
    _fit(p, _unit(p[k] - p[0]), _unit(p[-1 - k] - p[-1]), tol * tol, out)
    return out


def fit_closed(p, tol):
    loop = np.vstack([p, p[:1]])
    tc = _unit(p[3 % len(p)] - p[-3])
    out = []
    _fit(loop, tc, -tc, tol * tol, out)
    return out


# ---------------------------------------------------------------- trazado
def _sample(c, x0, y0, step=0.2):
    """Muestrea densamente una curva de potrace (coords 1x); devuelve puntos e índices de esquinas."""
    def P(q):
        return np.array([(q.x + x0) / S, (q.y + y0) / S])
    cur = P(c.start_point)
    pts = [cur]
    corners = []
    for seg in c.segments:
        if seg.is_corner:
            cc, e = P(seg.c), P(seg.end_point)
            for a, b, mark in ((cur, cc, True), (cc, e, False)):
                n = max(int(np.ceil(np.linalg.norm(b - a) / step)), 1)
                pts.extend(a + (b - a) * i / n for i in range(1, n + 1))
                if mark:
                    corners.append(len(pts) - 1)
            cur = e
        else:
            c1, c2, e = P(seg.c1), P(seg.c2), P(seg.end_point)
            L = np.linalg.norm(c1 - cur) + np.linalg.norm(c2 - c1) + np.linalg.norm(e - c2)
            n = max(int(np.ceil(L / step)), 2)
            pts.extend(bez(np.array([cur, c1, c2, e]), np.arange(1, n + 1) / n))
            cur = e
    pts = np.array(pts[:-1])
    return pts, sorted(set(i % len(pts) for i in corners))


def trace(mask4, tol=0.15, turd=64, pad=16):
    """Traza una máscara 4x y devuelve el atributo d (coordenadas 1x, comandos relativos)."""
    ys, xs = np.where(mask4)
    if len(xs) == 0:
        return ''
    x0, y0 = max(xs.min() - pad, 0), max(ys.min() - pad, 0)
    crop = mask4[y0:ys.max() + pad + 1, x0:xs.max() + pad + 1]
    crop = remove_small_holes(crop, max_size=60 * S * S)
    pl = potrace.Bitmap(~crop).trace(turdsize=turd, alphamax=1.0, opticurve=True, opttolerance=0.2)
    cmds = []

    def R(p):
        return (round(float(p[0]), 1), round(float(p[1]), 1))
    for c in pl:
        pts, corners = _sample(c, x0, y0)
        if len(pts) < 4:
            continue
        bz = []
        if not corners:
            bz = fit_closed(pts, tol)
        else:
            n = len(pts)
            for i, ci in enumerate(corners):
                cj = corners[(i + 1) % len(corners)]
                idx = list(range(ci, n)) + list(range(0, cj + 1)) if cj <= ci else list(range(ci, cj + 1))
                run = pts[idx]
                if len(run) < 2:
                    continue
                a, b = run[0], run[-1]
                L = np.linalg.norm(b - a)
                if L > 0 and (np.abs(cross2(b - a, run - a)) / L).max() < tol * 0.5:
                    bz.append(np.array([a, a, b, b]))
                else:
                    bz.extend(fit_open(run, tol))
        cur = R(bz[0][0])
        cmds.append(('M', list(cur)))
        for q in bz:
            p1, p2, e = R(q[1]), R(q[2]), R(q[3])
            a = np.array(cur)
            ab = np.array(e) - a
            L = np.linalg.norm(ab)
            straight = L > 0 and max(abs(cross2(ab, np.array(p1) - a)), abs(cross2(ab, np.array(p2) - a))) / L < 0.15
            if straight or (p1 == cur and p2 == e):
                if e != cur:
                    cmds.append(('l', [e[0] - cur[0], e[1] - cur[1]]))
            else:
                cmds.append(('c', [p1[0] - cur[0], p1[1] - cur[1], p2[0] - cur[0], p2[1] - cur[1], e[0] - cur[0], e[1] - cur[1]]))
            cur = e
        cmds.append(('z', []))
    return serialize(cmds)


# ---------------------------------------------------------------- color
def _hat(t, K):
    knots = np.linspace(0, 1, K)
    h = 1.0 / (K - 1)
    return np.clip(1 - np.abs(t[:, None] - knots[None, :]) / h, 0, 1)


def fit_linear(P, C, Ks=(2, 3, 4, 5), step=2, gain=0.04):
    """Degradado lineal (dirección + K paradas equiespaciadas) que mejor explica los colores C en P."""
    cen = P.mean(0)
    res = {}
    for K in Ks:
        best = None
        for th in np.arange(0, 180, step):
            d = np.array([np.cos(np.deg2rad(th)), np.sin(np.deg2rad(th))])
            t = (P - cen) @ d
            lo, hi = np.percentile(t, 0.5), np.percentile(t, 99.5)
            if hi - lo < 1e-6:
                continue
            B = _hat(np.clip((t - lo) / (hi - lo), 0, 1), K)
            X = np.clip(np.linalg.lstsq(B, C, rcond=None)[0], 0, 255)
            err = ((B @ X - C) ** 2).sum(1).mean()
            if best is None or err < best['err']:
                best = dict(lo=lo, hi=hi, X=X, err=err, d=d, K=K)
        res[K] = best
    ch = res[Ks[0]]
    for K in Ks[1:]:
        if res[K]['err'] < ch['err'] * (1 - gain):
            ch = res[K]
    return dict(p1=cen + ch['lo'] * ch['d'], p2=cen + ch['hi'] * ch['d'],
                stops=[(k / (ch['K'] - 1), ch['X'][k]) for k in range(ch['K'])],
                rmse=np.sqrt(ch['err'] / 3), flat_rmse=np.sqrt(((C - C.mean(0)) ** 2).sum(1).mean() / 3))


def hexc(c):
    c = np.clip(np.round(c), 0, 255).astype(int)
    s = '#%02x%02x%02x' % tuple(c)
    if s[1] == s[2] and s[3] == s[4] and s[5] == s[6]:
        s = '#' + s[1] + s[3] + s[5]
    return s
