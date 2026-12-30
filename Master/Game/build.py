from pathlib import Path
import base64
s=Path('game.html').read_text()
for f in ['yard1.png','yard2.png','duo.png']:
 s=s.replace(f,'data:image/png;base64,'+base64.b64encode(Path(f).read_bytes()).decode())
Path('public/index.html').write_text(s)
