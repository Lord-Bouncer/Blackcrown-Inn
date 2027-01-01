"""Build the standalone demo. Prefer WebP on machines with ImageMagick."""
import base64
from pathlib import Path
import shutil
import subprocess

source = Path('game.html').read_text()
source=source.replace('/* panels */', Path('panels.css').read_text())
for script in ('hall.js', 'service.js', 'visitors.js', 'shifts.js', 'trade.js', 'provisions.js', 'kitchen.js', 'furniture.js', 'finishes.js', 'layout.js', 'panels.js', 'expansion.js', 'district.js', 'serving.js', 'legacy.js', 'club.js', 'rugs.js', 'interior.js', 'parties.js', 'cheats.js'):
    source = source.replace(f'<script src="{script}"></script>', '<script>' + Path(script).read_text() + '</script>')
levels = ['I-v3','II','III']
hall = [f'../Art/Hall/{name}.png' for name in ['Millwork','Upper','Trinkets','Interiors','Brom-work','H01', 'Worn', 'Kitchen',  'Ingredients', 'Club', 'Vespera', 'Herbalist', 'Merchant', 'Guard', 'Works', 'Details', 'Scenes', 'Angles', 'Dishes', 'Seating', 'Bar-T1', 'Fisher', 'Courier', 'hero-seat', 'Brom-sheet', 'Guest-sheet', 'Guest-seat'] + [f'A0{i}' for i in [1,2,4,5,6,7]]]
for asset in ['duo.png'] + hall + [f'../Art/yard-{level}.png' for level in levels]:
    assert source.count(asset) == 1, asset
    kind = 'png'
    data = Path(asset).read_bytes()
    if asset != 'duo.png' and shutil.which('convert'):
        kind = 'webp'
        data = subprocess.check_output(['convert', asset, '-quality', '96', 'webp:-'])
    source = source.replace(asset, f'data:image/{kind};base64,' + base64.b64encode(data).decode())
Path('public').mkdir(exist_ok=True)
Path('public/index.html').write_text(source)

# Pages serves the root of main. Keep the offline copy byte-identical.
Path('../../index.html').write_text(source)
