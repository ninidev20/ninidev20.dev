"""Genera static/og.jpg (1200×630) a partir de scripts/og.html con Playwright."""
from pathlib import Path
from playwright.sync_api import sync_playwright

raiz = Path(__file__).resolve().parent.parent
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1200, 'height': 630})
    pg.goto((raiz / 'scripts' / 'og.html').as_uri(), wait_until='networkidle')
    pg.wait_for_timeout(300)
    tmp = raiz / 'scripts' / '.og.png'
    pg.locator('.og').screenshot(path=str(tmp))
    b.close()
    from PIL import Image
    Image.open(tmp).convert('RGB').save(raiz / 'static' / 'og.jpg', 'JPEG', quality=86, optimize=True, progressive=True)
    tmp.unlink()
