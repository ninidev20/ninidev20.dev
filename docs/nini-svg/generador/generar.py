"""Genera static/brand/nini.svg (Nini por capas) a partir de static/brand/nini.png.

Uso (desde la raíz del repo):
    python3 docs/nini-svg/generador/generar.py
Requiere: numpy, scipy, opencv-python, scikit-image, pillow, potracer.

Método, en corto:
1. Se segmenta el PNG por color: «no oscuro» (canal azul > 128) y, dentro de eso,
   blanco (verde > 150) frente a violeta. Cada pieza conectada se identifica con
   un punto semilla.
2. Se construye a 4x la máscara de cada parte (más las partes ocultas que hacen
   falta para animar por capas: siluetas negras, la aleta bajo el anillo, el
   corte negro del anillo, etc.).
3. Cada máscara se traza con potrace y se reajusta con curvas Bézier (Schneider)
   a 0,15 px de tolerancia.
4. El color de cada parte es un degradado lineal ajustado por mínimos cuadrados
   a los píxeles del PNG. El brillo de ojos y destello es un filtro SVG cuyos
   parámetros se ajustaron (Nelder-Mead) contra el halo del PNG.
"""
import sys, re, json
from pathlib import Path
import numpy as np, cv2
from PIL import Image
from scipy import ndimage as ndi

sys.path.insert(0, str(Path(__file__).resolve().parent))
from vector import S, dil, ero, up_nearest, to1x, ellipse_mask, fmt, trace, fit_linear, hexc

REPO = Path(__file__).resolve().parents[3]
PNG = REPO / 'static/brand/nini.png'
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else REPO / 'static/brand/nini.svg'

N = 1254
R = 14            # grosor (px) del contorno negro tipo sticker y de las juntas negras
TOL = 0.15        # tolerancia (px) del reajuste de curvas
OSCURO = '#050110'  # color exacto del fondo y de los contornos negros del PNG

# Brillo (filtro) ajustado contra el halo del PNG: dos desenfoques gaussianos sumados.
BRILLO_OJO = dict(s1=3.22, s2=14.28, w1=0.667, w2=1.501, rgb=(153.1, 28.3, 254.3))
BRILLO_DESTELLO = dict(s1=4.292, s2=18.82, w1=0.115, w2=0.659, rgb=(108.0, 10.0, 231.3))

# Puntos semilla (x, y) de cada pieza del PNG
SEMILLAS = dict(cresta=(600, 260), destello=(985, 376), casco=(500, 450), anillo=(500, 990),
                reflejo=(830, 545), lateral=(956, 614), ojo_izq=(560, 660), ojo_der=(800, 660),
                aur_centro=(341, 701), aleta_sup=(489, 913),
                px1=(225, 386), px2=(295, 417), px3=(244, 470), px4=(980, 839), px5=(925, 900), px6=(863, 956))
SEMILLA_ALETA_INF = (723, 966)   # parte blanca de la aleta inferior (pegada al anillo)
SEMILLA_AUR_BORDE = (425, 700)   # pared interior violeta del auricular
# Contorno exterior del auricular: elipse ajustada a su borde visible
E_AUR = ((386.05, 695.98), (231.58, 285.21), 160.76)
# Corte del anillo en «atrás» (las dos puntas) y «frente» (el arco que pasa por delante)
CENTRO_ORBITA = (660.0, 700.0)
ANG_A, ANG_B, SOLAPE = -8.0, 152.0, 1.5


def log(*a):
    print(*a, file=sys.stderr)


# ================================================================ 1. segmentación
a = np.array(Image.open(PNG).convert('RGB')).astype(np.float32)
assert a.shape[:2] == (N, N)
nd1 = a[..., 2] > 128
w1 = nd1 & (a[..., 1] > 150)
v1 = nd1 & ~w1
lab = cv2.connectedComponents(nd1.astype(np.uint8), connectivity=8)[1]
labw = cv2.connectedComponents(w1.astype(np.uint8), connectivity=8)[1]
labv = cv2.connectedComponents(v1.astype(np.uint8), connectivity=8)[1]
ID = {k: lab[y, x] for k, (x, y) in SEMILLAS.items()}
assert all(ID.values()) and len(set(ID.values())) == len(ID), ID
ID_ALETA_INF = labw[SEMILLA_ALETA_INF[1], SEMILLA_ALETA_INF[0]]
ID_AUR_BORDE = labv[SEMILLA_AUR_BORDE[1], SEMILLA_AUR_BORDE[0]]

up = cv2.resize(a, (N * S, N * S), interpolation=cv2.INTER_CUBIC)
B4, G4 = up[..., 2], up[..., 1]
del up
ND4 = B4 > 128
W4 = ND4 & (G4 > 150)


def zona(names, grow=3, L=None, ids=None):
    L = lab if L is None else L
    ids = [ID[n] for n in names] if ids is None else ids
    return up_nearest(dil(np.isin(L, ids), grow))


# ================================================================ 2. máscaras (4x)
M = {}
crest = ND4 & zona(['cresta'])
M['cresta'] = crest
hi = W4 & zona(['cresta'])
n, hl = cv2.connectedComponents(hi.astype(np.uint8))
big = sorted((hl == i for i in range(1, n)), key=lambda m: -m.sum())[:2]
big.sort(key=lambda m: np.where(m)[1].mean())
M['cresta_luz_izq'], M['cresta_luz_der'] = big

head = ND4 & zona(['casco'])
M['casco'] = head
M['lateral'] = ND4 & zona(['lateral'])
finup = ND4 & zona(['aleta_sup'])
z7 = zona(['anillo'])
# Violeta «de verdad» (azul muy por encima del verde). El borde antialias blanco→oscuro
# también cae en «no oscuro y no blanco», pero es gris: no debe contarse como anillo.
VIO4 = (B4 - G4) > 60
finlo = ND4 & ~VIO4 & z7 & zona(None, L=labw, ids=[ID_ALETA_INF])
ring = ND4 & VIO4 & z7 & ~finlo
n, l, st, _ = cv2.connectedComponentsWithStats(ring.astype(np.uint8))
ring = l == (1 + np.argmax(st[1:, 4]))

# Aleta inferior: continúa bajo el anillo y su junta negra hasta la cabeza. Se prolongan
# sus bordes izquierdo y derecho por sus tangentes y se recorta con el anillo + la junta.
inside = np.zeros(ND4.shape, bool)
rows = np.arange(ND4.shape[0])
for x in range(370 * S, 860 * S):
    col = np.where(ring[:, x] & (rows > 800 * S))[0]
    if len(col):
        inside[:col.min(), x] = True
gap = (~ND4) & inside & dil(ring, 30 * S) & ~dil(head, 14 * S)
Q = np.array([[575, 812], [665, 962], [750, 1000], [795, 890], [842, 790]], np.float64)
Qm = np.zeros(ND4.shape, np.uint8)
cv2.fillPoly(Qm, [np.round(Q * S * 16).astype(np.int32)], 1, shift=4)
H = (Qm > 0) & (dil(ring, S) | gap)
M['aletas'] = ndi.binary_closing(finup | finlo | H, structure=np.ones((5, 5)))
M['anillo_corte'] = dil(H & ~finlo, 2 * S) & ~(finup | finlo | head)

# Anillo: atrás = las dos puntas; frente = el arco inferior (con solape bajo el frente)
yy, xx = np.where(ring)
ang = np.degrees(np.arctan2((yy + .5) / S - CENTRO_ORBITA[1], (xx + .5) / S - CENTRO_ORBITA[0]))
def _pick(sel):
    m = np.zeros_like(ring)
    m[yy[sel], xx[sel]] = True
    return m
M['anillo_atras'] = _pick((ang < ANG_A + SOLAPE) | (ang > ANG_B - SOLAPE))
M['anillo_frente'] = _pick(~((ang < ANG_A) | (ang > ANG_B)))
ring_back_vis = _pick((ang < ANG_A) | (ang > ANG_B))
n, l, st, cen = cv2.connectedComponentsWithStats(M['anillo_atras'].astype(np.uint8))
M['anillo_brillo'] = l == (1 + np.argmax(cen[1:, 0]))   # punta superior derecha

# Auricular
E4 = ellipse_mask(ND4.shape, E_AUR)
ear_disk = ndi.binary_fill_holes(head & E4)
opening = ear_disk & ~(head & E4)
rim = ND4 & ~W4 & zona(None, grow=2, L=labv, ids=[ID_AUR_BORDE]) & ear_disk
ear_white = ndi.binary_fill_holes((head & E4) & ~rim) & ~ndi.binary_fill_holes(opening | rim)
M['aur_aro'] = ear_white
M['aur_borde'] = (rim | (dil(rim, 2 * S) & ear_white)) & ear_disk
M['aur_base'] = dil(opening | rim, 2 * S) & ear_disk
M['aur_centro'] = ND4 & zona(['aur_centro'])

# Siluetas negras (contorno tipo sticker y juntas negras entre piezas)
M['cresta_silueta'] = dil(crest, R * S) & ~dil(ring_back_vis, S)
body = head | M['lateral'] | M['aletas'] | E4
M['casco_silueta'] = ndi.binary_fill_holes(dil(body, R * S)) & ~dil(crest | ring_back_vis, S)

# Visor (hueco de la cabeza) y su reflejo
holes = ndi.binary_fill_holes(head) & ~head
hl = cv2.connectedComponents(holes.astype(np.uint8))[1]
visor = ndi.binary_fill_holes(hl == hl[650 * S, 650 * S]) & ~E4
M['visor'] = ero(visor, S)
refl_zone = dil(lab == ID['reflejo'], 45) & ~dil(np.isin(lab, [ID['ojo_izq'], ID['ojo_der']]), 22) & ~dil(lab == ID['casco'], 3)
refl = (B4 > 60) & up_nearest(refl_zone)
n, l, st, _ = cv2.connectedComponentsWithStats(refl.astype(np.uint8))
M['reflejo'] = l == (1 + np.argmax(st[1:, 4]))

M['ojo_izq'] = W4 & zona(['ojo_izq'])
M['ojo_der'] = W4 & zona(['ojo_der'])
M['destello'] = ND4 & zona(['destello'])
for k in ['px1', 'px2', 'px3', 'px4', 'px5', 'px6']:
    M[k] = ND4 & zona([k])
log('máscaras listas')

# ================================================================ 3. SVG
grads = []


def foff(o):
    s = ('%.3f' % o).rstrip('0').rstrip('.')
    return s[1:] if s.startswith('0.') else s


def colors_of(m1, erode=2):
    m = ero(m1, erode) if erode > 0 else m1
    if m.sum() < 30:
        m = m1
    ys, xs = np.where(m)
    return np.column_stack([xs + 0.5, ys + 0.5]), a[ys, xs]


def lin(gid, m1, erode=2, **kw):
    P, C = colors_of(m1, erode)
    g = fit_linear(P, C, **kw)
    stops = ''.join('<stop offset="%s" stop-color="%s"/>' % (foff(o), hexc(c)) for o, c in g['stops'])
    grads.append('<linearGradient id="%s" gradientUnits="userSpaceOnUse" x1="%s" y1="%s" x2="%s" y2="%s">%s</linearGradient>' % (
        gid, fmt(g['p1'][0]), fmt(g['p1'][1]), fmt(g['p2'][0]), fmt(g['p2'][1]), stops))
    log('degradado %-16s %d paradas, rmse %.1f (plano %.1f)' % (gid, len(g['stops']), g['rmse'], g['flat_rmse']))
    return 'url(#%s)' % gid


def path(m4, fill, extra=''):
    return '<path%s fill="%s" d="%s"/>' % (extra, fill, trace(m4, TOL))


def group(gid, *items):
    return '<g id="%s">\n%s\n</g>' % (gid, '\n'.join(items))


wmask = labw > 0

# anillo: un degradado común a sus piezas + brillo radial en la punta superior derecha
g_ring = lin('g-anillo', to1x(ring, N), erode=3, Ks=(3, 4, 5, 6, 7))
grads.append('<radialGradient id="g-anillo-brillo" gradientUnits="userSpaceOnUse" cx="1036" cy="456.5" r="95">'
             + ''.join('<stop offset="%s" stop-color="#ffc6ff" stop-opacity="%s"/>' % (foff(o), op)
                       for o, op in [(0, '.8'), (.25, '.65'), (.35, '.45'), (.5, '.28'), (.7, '.17'), (.85, '.06'), (1, '0')])
             + '</radialGradient>')
atras = group('nini-anillo-atras', path(M['anillo_atras'], g_ring), path(M['anillo_brillo'], 'url(#g-anillo-brillo)'))
frente = group('nini-anillo-frente', path(M['anillo_corte'], OSCURO), path(M['anillo_frente'], g_ring))

crest1 = to1x(crest, N) & ~to1x(dil(M['cresta_luz_der'] | M['cresta_luz_izq'], 2 * S), N)
cresta = group('nini-cresta',
               path(M['cresta_silueta'], OSCURO),
               path(crest, lin('g-cresta', crest1)),
               path(M['cresta_luz_izq'], lin('g-cresta-luz-izq', to1x(M['cresta_luz_izq'], N), erode=1)),
               path(M['cresta_luz_der'], lin('g-cresta-luz-der', to1x(M['cresta_luz_der'], N), erode=1)))

casco = group('nini-casco',
              path(M['casco_silueta'], OSCURO),
              path(head, lin('g-casco', to1x(head & ~E4, N) & wmask)),
              path(M['lateral'], lin('g-lateral', to1x(M['lateral'], N), erode=1)),
              path(M['aletas'], lin('g-aleta', to1x(finup | finlo, N))))

auricular = group('nini-auricular',
                  path(M['aur_base'], OSCURO),
                  path(M['aur_borde'], lin('g-aur-borde', labv == ID_AUR_BORDE, erode=1)),
                  path(M['aur_centro'], lin('g-aur-centro', lab == ID['aur_centro'])),
                  path(M['aur_aro'], lin('g-aur-aro', to1x(ear_white, N) & wmask)))

visor_g = group('nini-visor', path(M['visor'], OSCURO),
                path(M['reflejo'], lin('g-reflejo', ero(to1x(M['reflejo'], N), 1) & (a[..., 2] > 40), erode=0)))

ojo_i = group('nini-ojo-izq', path(M['ojo_izq'], '#fff', ' filter="url(#f-ojo)"'))
ojo_d = group('nini-ojo-der', path(M['ojo_der'], '#fff', ' filter="url(#f-ojo)"'))
destello = group('nini-destello', path(M['destello'], lin('g-destello', to1x(M['destello'], N)), ' filter="url(#f-destello)"'))

rects = []
for i, k in enumerate(['px1', 'px2', 'px3', 'px4', 'px5', 'px6'], 1):
    m = M[k]
    ys, xs = np.where(m)
    x0, x1, y0, y1 = xs.min() / S, (xs.max() + 1) / S, ys.min() / S, (ys.max() + 1) / S
    w, h = x1 - x0, y1 - y0
    rx = np.sqrt(max(w * h - m.sum() / S / S, 0) / (4 - np.pi))   # radio de esquina por área
    yy1, xx1 = np.where(ero(to1x(m, N), 2))
    v = (yy1 + 0.5 - y0) / h
    X = np.linalg.lstsq(np.column_stack([1 - v, v]), a[yy1, xx1], rcond=None)[0]
    grads.append('<linearGradient id="g-px%d" x2="0" y2="1"><stop stop-color="%s"/><stop offset="1" stop-color="%s"/></linearGradient>' % (i, hexc(X[0]), hexc(X[1])))
    rects.append('<rect x="%s" y="%s" width="%s" height="%s" rx="%s" fill="url(#g-px%d)"/>' % (fmt(x0), fmt(y0), fmt(w), fmt(h), fmt(rx), i))
pixeles = group('nini-pixeles', *rects)


def f3(v):
    return ('%.3f' % v).rstrip('0').rstrip('.') or '0'


def glow(fid, p, box):
    r, g, b = [c / 255 for c in p['rgb']]
    return ('<filter id="%s" x="%s" y="%s" width="%s" height="%s" color-interpolation-filters="sRGB">'
            '<feGaussianBlur in="SourceAlpha" stdDeviation="%s" result="a"/>'
            '<feGaussianBlur in="SourceAlpha" stdDeviation="%s" result="b"/>'
            '<feComposite in="a" in2="b" operator="arithmetic" k2="%s" k3="%s"/>'
            '<feColorMatrix values="0 0 0 0 %s 0 0 0 0 %s 0 0 0 0 %s 0 0 0 1 0"/>'
            '<feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>') % (
        fid, *box, f3(p['s1']), f3(p['s2']), f3(p['w1']), f3(p['w2']), f3(r), f3(g), f3(b))


filters = [glow('f-ojo', BRILLO_OJO, ('-40%', '-60%', '180%', '220%')),
           glow('f-destello', BRILLO_DESTELLO, ('-40%', '-40%', '180%', '180%'))]

svg = '\n'.join([
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1254 1254" role="img" aria-labelledby="nini-titulo">',
    '<title id="nini-titulo">Nini, la mascota de NiniDev20</title>',
    '<!-- Nini por capas. Ids y uso en docs/nini-svg/README.md. Sin fondo: nini.svg#nini-sin-fondo -->',
    '<defs>', *grads, *filters, '</defs>',
    '<style>#nini-sin-fondo:target~#nini-fondo{display:none}</style>',
    '<g id="nini-sin-fondo"/>',
    group('nini-fondo', '<rect width="1254" height="1254" fill="%s"/>' % OSCURO),
    atras, cresta, casco, auricular, visor_g, ojo_i, ojo_d, frente, destello, pixeles,
    '</svg>', ''])
# prefijo nini- en ids de degradados y filtros (evita choques si se incrusta en una página)
svg = re.sub(r'id="([gf]-[^"]+)"', r'id="nini-\1"', svg)
svg = re.sub(r'url\(#([gf]-[^)]+)\)', r'url(#nini-\1)', svg)
OUT.write_text(svg)
log('escrito %s (%d bytes)' % (OUT, len(svg.encode())))
