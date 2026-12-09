"""Valida static/brand/nini.svg contra static/brand/nini.png y genera las imágenes de docs/nini-svg/.

Uso (desde la raíz del repo):
    python3 docs/nini-svg/generador/comparar.py
Renderiza el SVG en Chrome (Playwright) y, como segunda opinión, con rsvg-convert.
Requiere: numpy, opencv-python, pillow, playwright + Chrome, rsvg-convert.
"""
import io, re, sys, json, subprocess
from pathlib import Path
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont

REPO = Path(__file__).resolve().parents[3]
PNG = REPO / 'static/brand/nini.png'
SVG = REPO / 'static/brand/nini.svg'
DOCS = REPO / 'docs/nini-svg'
CHROME = '/usr/bin/google-chrome'
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 22)
FONT_S = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15)
CLARO = (244, 241, 250)

svg_src = SVG.read_text()
ref_full = Image.open(PNG).convert('RGB')


def hide(svg, ids):
    for i in ids:
        svg = svg.replace('<g id="%s">' % i, '<g id="%s" display="none">' % i, 1)
    return svg


def chrome_renders(jobs):
    """jobs: lista de (svg, tamaño, fondo css). Devuelve imágenes RGBA."""
    from playwright.sync_api import sync_playwright
    out = []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        for svg, size, bg in jobs:
            pg = b.new_page(viewport={'width': size, 'height': size}, device_scale_factor=1)
            body = svg.replace('<svg ', '<svg width="%d" height="%d" ' % (size, size), 1)
            pg.set_content('<!doctype html><html><body style="margin:0;background:%s">%s</body></html>' % (bg, body))
            pg.wait_for_timeout(150)
            out.append(Image.open(io.BytesIO(pg.screenshot(omit_background=(bg == 'transparent')))).convert('RGBA'))
            pg.close()
        b.close()
    return out


def rsvg(svg, size):
    png = subprocess.run(['rsvg-convert', '-w', str(size), '-h', str(size)], input=svg.encode(), capture_output=True, check=True).stdout
    return Image.open(io.BytesIO(png)).convert('RGB')


def ref_at(size):
    # el PNG se reduce con Lanczos; la métrica principal es a 1254 px (sin remuestreo)
    return ref_full if size == 1254 else ref_full.resize((size, size), Image.LANCZOS)


def classes(x):
    B, G = x[..., 2], x[..., 1]
    nd = B > 128
    w = nd & (G > 150)
    return w, nd & ~w, ~nd


def metrics(img, ref):
    x = np.asarray(img.convert('RGB'), np.float32)
    r = np.asarray(ref, np.float32)
    mse = ((x - r) ** 2).mean()
    iou = [float((p & q).sum() / (p | q).sum()) for p, q in zip(classes(x), classes(r))]
    return dict(mad=float(np.abs(x - r).mean()), psnr=float(10 * np.log10(255 ** 2 / mse)),
                iou_blanco=iou[0], iou_violeta=iou[1], iou_negro=iou[2])


def label(im, text, font=FONT, pad=8):
    d = ImageDraw.Draw(im)
    tw = d.textlength(text, font=font)
    d.rectangle([0, 0, tw + 2 * pad, font.size + 2 * pad], fill=(0, 0, 0))
    d.text((pad, pad - 2), text, fill=(255, 255, 255), font=font)
    return im


def row(tiles, gap=12, bg=(255, 255, 255)):
    h = max(t.height for t in tiles)
    out = Image.new('RGB', (sum(t.width for t in tiles) + gap * (len(tiles) - 1), h), bg)
    x = 0
    for t in tiles:
        out.paste(t, (x, 0))
        x += t.width + gap
    return out


def contours_over(ref, svg_img):
    r = np.asarray(ref, np.uint8)
    s = np.asarray(svg_img.convert('RGB'), np.float32)
    base = (r.astype(np.float32) * 0.5).astype(np.uint8)
    w, v, d = classes(s)
    th = 1 if r.shape[0] <= 256 else 2
    for m, col in [(~d, (0, 255, 120)), (w, (255, 220, 0))]:
        e = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_GRADIENT, np.ones((th, th), np.uint8)) > 0
        base[e] = col
    return Image.fromarray(base)


def save(im, name):
    im.save(DOCS / name, 'WEBP', quality=86, method=6)
    print('  ', name, (DOCS / name).stat().st_size // 1024, 'KB')


DOCS.mkdir(parents=True, exist_ok=True)
sizes = [64, 256, 1024, 1254]
r_main = chrome_renders([(svg_src, s, '#050110') for s in sizes])
res = {}
for s, im in zip(sizes, r_main):
    res['chrome_%d' % s] = metrics(im, ref_at(s))
    res['rsvg_%d' % s] = metrics(rsvg(svg_src, s), ref_at(s))
# misma reducción a ambos (render de Chrome a 1254 px → Lanczos): separa forma/color del antialiasing
big = r_main[-1].convert('RGB')
for s in sizes[:3]:
    res['chrome1254_reducido_%d' % s] = metrics(big.resize((s, s), Image.LANCZOS), ref_at(s))
for k, v in res.items():
    print('%-24s MAD %.2f  PSNR %.2f dB  IoU blanco %.4f violeta %.4f negro %.4f' % (k, v['mad'], v['psnr'], v['iou_blanco'], v['iou_violeta'], v['iou_negro']))
json.dump(res, open(DOCS / 'metricas.json', 'w'), indent=1)

# --- lado a lado y superpuestos a 64, 256 y 1024 px
for s, im in zip(sizes[:3], r_main[:3]):
    ref = ref_at(s)
    svg_rgb = im.convert('RGB')
    zoom = 4 if s == 64 else 1
    def Z(x):
        return x.resize((s * zoom, s * zoom), Image.NEAREST) if zoom > 1 else x
    f = FONT if s > 256 else FONT_S
    sfx = ' (×4)' if zoom > 1 else ''
    save(row([label(Z(ref.copy()), 'PNG original · %d px%s' % (s, sfx), f),
              label(Z(svg_rgb.copy()), 'SVG · %d px%s' % (s, sfx), f)]), 'lado-a-lado-%d.webp' % s)
    blend = Image.blend(ref, svg_rgb, 0.5)
    diff = np.clip(np.abs(np.asarray(ref, np.float32) - np.asarray(svg_rgb, np.float32)) * 4, 0, 255).astype(np.uint8)
    save(row([label(Z(blend), 'Mezcla 50 %', f),
              label(Z(contours_over(ref, svg_rgb)), 'Bordes del SVG sobre el PNG' if s > 256 else 'Bordes SVG / PNG', f),
              label(Z(Image.fromarray(diff)), 'Diferencia ×4', f)]), 'superpuesto-%d.webp' % s)

# --- sin fondo (fondo oculto) sobre claro y sobre damero, y sin anillo
S2 = 512
jobs = [(hide(svg_src, ['nini-fondo']), S2, 'rgb(%d,%d,%d)' % CLARO),
        (hide(svg_src, ['nini-fondo']), S2, 'repeating-conic-gradient(#ccc 0 25%,#fff 0 50%) 0 0/32px 32px'),
        (hide(svg_src, ['nini-anillo-atras', 'nini-anillo-frente']), S2, '#050110')]
a, b, c = chrome_renders(jobs)
save(row([label(a.convert('RGB'), 'Sin fondo (fondo claro)'), label(b.convert('RGB'), 'Sin fondo (transparencia)'),
          label(c.convert('RGB'), 'Capas: sin el anillo')]), 'sin-fondo.webp')

# --- despiece: cada capa sola
ids = re.findall(r'<g id="(nini-[a-z-]+)">', svg_src)
ids = [i for i in ids if i not in ('nini-fondo',)]
T = 300
jobs = []
for i in ids:   # cada capa sola, sin fondo, sobre gris para ver también las piezas negras
    jobs.append((hide(svg_src, ['nini-fondo'] + [j for j in ids if j != i]), T, '#8c8799'))
tiles = [label(im.convert('RGB'), '#' + i, FONT_S) for i, im in zip(ids, chrome_renders(jobs))]
cols = 4
rows_ = [row(tiles[k:k + cols], 8, (40, 30, 60)) for k in range(0, len(tiles), cols)]
W = max(r.width for r in rows_)
sheet = Image.new('RGB', (W, sum(r.height for r in rows_) + 8 * (len(rows_) - 1)), (40, 30, 60))
y = 0
for r_ in rows_:
    sheet.paste(r_, (0, y))
    y += r_.height + 8
save(sheet, 'capas.webp')
