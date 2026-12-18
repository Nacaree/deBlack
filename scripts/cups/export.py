"""Make the site's copy of a finished cup: export.py <cup-name> [<cup-name> ...]   (or --all)

scripts/cups/full/<name>.webp (720 px wide, the master every step works on) ->
src/img/cups/<name>.webp (480 px wide: sharp at 2x at the largest size the site shows, 14rem on
the homepage), and the <img> width/height in the pages. Never touches src/img/hero-cup.webp.
"""
import re
import sys
from pathlib import Path

from PIL import Image

WIDTH = 480
ROOT = Path(__file__).resolve().parents[2]
FULL = ROOT / 'scripts/cups/full'
PAGES = [ROOT / 'src/menu/index.html', ROOT / 'src/index.html', ROOT / 'src/styleguide/index.html']

names = sys.argv[1:]
if names == ['--all']:
    # Only cups the pages show: caramel-frappe is kept as a master but not published.
    shown = ''.join(page.read_text(encoding='utf-8') for page in PAGES)
    names = sorted(path.stem for path in FULL.glob('*.webp') if f'/img/cups/{path.stem}.webp' in shown)
for name in names:
    cup = Image.open(FULL / f'{name}.webp').convert('RGBA')
    size = (WIDTH, round(cup.height * WIDTH / cup.width))
    cup.resize(size, Image.LANCZOS).save(ROOT / f'src/img/cups/{name}.webp', 'WEBP', quality=82, alpha_quality=90, method=6)
    pattern = r'(/img/cups/' + re.escape(name) + r'\.webp" alt="[^"]*" )width="\d+" height="\d+"'
    total = 0
    for page in PAGES:
        html, count = re.subn(pattern, rf'\g<1>width="{size[0]}" height="{size[1]}"', page.read_text(encoding='utf-8'))
        if count:
            page.write_text(html, encoding='utf-8')
        total += count
    print(f'  {name}: {size[0]} x {size[1]}, ' + (f'{total} <img> updated' if total else 'not used yet; add an <img class="cup"> for it in src/menu/index.html'))
