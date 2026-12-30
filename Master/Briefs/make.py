from pathlib import Path
import json
folder = Path(__file__).resolve().parent
docs = [next(folder.glob(f'{n}-*.txt')).read_text() for n in ('01','02')]
page = (folder/'prompts.template').read_text().replace('DATA_HERE',json.dumps(docs,ensure_ascii=False))
(folder/'../Game/public/prompts.html').write_text(page)
