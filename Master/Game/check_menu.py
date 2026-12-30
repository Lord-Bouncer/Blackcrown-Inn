"""Small-screen menu, v1 conversion and consecutive orders with prepaid stock."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
out=Path(os.environ.get('SHOTS','/tmp/market'))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=320,height=568),is_mobile=True,has_touch=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.set_default_timeout(12000)
 p.add_init_script('window.clock=1800000000000;Date.now=()=>window.clock')
 p.goto(os.environ.get('GAME_URL','http://127.0.0.1:3000/'),timeout=60000)
 p.wait_for_function('ready')
 p.evaluate("""()=>{const d=gameData();delete d.reserve;delete d.sales;delete d.bundle;
 Object.assign(d,{version:1,served:1,cash:8,task:5,inside:true,x:424,y:388});
 localStorage.setItem(saveKey,JSON.stringify(d));ready=false}""")
 def reload():
  p.reload()
  p.wait_for_function('ready')
  assert p.evaluate('valid(gameData())')
 def ok():p.locator('#ok').tap()
 def pick(text):p.locator('#market').get_by_role('button',name=text,exact=True).tap()
 def snap(name):
  p.wait_for_timeout(200)
  p.screenshot(path=out/(name+'.png'))
 def advance(ms):p.evaluate('ms=>{clock+=ms;updateService()}',ms)
 reload()
 assert p.evaluate('served===1&&cash===8&&inside')
 p.evaluate('supplies()')
 pick('Жаркое');pick('Сидр');pick('2')
 assert p.locator('#ok').is_disabled()
 pick('1')
 assert p.evaluate('dlg.scrollHeight<=dlg.clientHeight && dlg.scrollWidth<=dlg.clientWidth')
 snap('menu')
 ok()
 advance(1800);snap('runner')
 advance(4000);snap('courier')
 assert p.evaluate('cash===2&&bundle===3&&isCourier()')
 p.evaluate('cook()');ok()
 reload()
 advance(6000)
 assert p.evaluate("order==='cooked'&&bundle===3")
 p.evaluate('serve()');snap('paid');ok()
 assert p.evaluate('cash===13&&served===2&&isCourier()&&valid(gameData())')
 advance(9200)
 p.evaluate('supplies()');pick('Похлёбка');pick('3');ok()
 reload()
 assert p.evaluate('cash===1&&reserve===2&&bundle===2&&!valid({...gameData(),reserve:1})')
 for n in range(3):
  advance(6000)
  assert p.evaluate("order==='waiting'&&valid(gameData())")
  p.evaluate('cook()');ok()
  p.evaluate('serve()');ok()
  advance(9100)
 assert p.evaluate("order==='empty'&&cash===25&&served===5&&valid(gameData())")
 p.locator('#ledger').tap();snap('accounts')
 assert not errors,errors
 print('Menu, migration and three prepaid orders PASS')
 b.close()
