"""Supplier changes must not reprice purchased stock."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.environ.get('SHOTS','/tmp/trade'))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=320,height=568),is_mobile=True,has_touch=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.set_default_timeout(16000)
 p.goto(os.environ.get('GAME_URL','http://127.0.0.1:3000/'),timeout=60000)
 p.wait_for_function('ready')
 p.evaluate("task=5;setLevel(1);cash=29;served=8;sales[0]=8;changeScene(true);supplies()")
 def ok():p.locator('#ok').tap()
 p.locator('.terms').tap()
 p.get_by_text('Пивоварня',exact=False).tap()
 p.screenshot(path=out/'supplier.png')
 ok()
 assert p.locator('#ok').inner_text()=='Купить за 4 сер.'
 ok()
 p.evaluate('hallAction(2)')
 p.get_by_role('button',name='Поставки и цены').tap()
 p.get_by_text('Рынок',exact=False).tap()
 p.locator('.switches').nth(1).locator('button').last.tap()
 ok()
 p.evaluate('supplies()');ok()
 p.reload();p.wait_for_function('ready')
 p.wait_for_function('tables.every(g=>g&&!entering(g))')
 assert p.evaluate("tables[0].item===9&&tables[1].item===18&&cash===22&&capacity()===12")
 for i in [0,1]:
  p.evaluate('cook()');ok()
  p.evaluate(f'serve({i})');ok()
 assert p.evaluate("cash===35&&fame()===10&&capacity()===18&&valid(gameData())")
 p.locator('#ledger').tap()
 p.screenshot(path=out/'reputation.png')
 assert not errors,errors
 print('Quality, pricing, reputation and locked receipts PASS')
 b.close()
