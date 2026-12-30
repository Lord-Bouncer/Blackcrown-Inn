"""Third table purchase, serving out of order and storage."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.environ.get('SHOTS','/tmp/shop'))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.set_default_timeout(16000)
 p.goto(os.environ.get('GAME_URL','http://127.0.0.1:3000/'),timeout=60000)
 p.wait_for_function('ready')
 p.evaluate('task=5;setLevel(1);cash=29;served=8;sales[0]=8;changeScene(true)')
 def openShop(owned=False):
  p.locator('#ledger').tap()
  p.get_by_role('button',name='Мебель для зала').tap()
  if owned:p.locator('#ok').tap()
 def pick(i):p.locator('.goods button').nth(i).tap()
 def move(a,b):
  r=p.locator('#map').bounding_box()
  p.touchscreen.tap(r['x']+a*r['width']/512,r['y']+(b-16)*r['height']/768)
 def snap(name):
  p.wait_for_timeout(200)
  p.screenshot(path=out/(name+'.png'))
 openShop();snap('catalog3');pick(3)
 p.locator('#placePiece').tap()
 assert p.evaluate("cash===17&&tables.length===3&&valid(gameData())&&!walk(368,530)")
 move(370,552)
 p.wait_for_function('sitting&&chair===2')
 p.locator('#seat').tap()
 p.evaluate('supplies()')
 p.locator('#market').get_by_role('button',name='Трио',exact=True).tap()
 p.locator('#ok').tap()
 p.wait_for_function('tables.every(g=>g&&Date.now()>g.arrivedAt+pour)',timeout=30000)
 p.reload();p.wait_for_function('ready')
 assert p.evaluate('tables.length===3&&tables.every(waiting)&&cash===4&&new Set(tables.map(g=>g.item)).size===3&&valid(gameData())')
 snap('three')
 openShop(True)
 assert p.locator('.goods button').first.is_disabled()
 p.locator('#back').tap()
 for i in [2,0,1]:
  p.evaluate('cook()')
  for j in range(3):
   if p.locator('#category').inner_text().lower().startswith('стол '+str(i+1)):break
   p.locator('#otherOrder').tap()
  p.locator('#ok').tap()
  assert p.evaluate(f'cooked(tables[{i}])')
  if i==2:
   move(370,455)
   p.wait_for_selector('dialog[open]')
  else:p.evaluate(f'serve({i})')
  assert p.evaluate(f'paid(tables[{i}])&&valid(gameData())')
  p.locator('#ok').tap()
 p.wait_for_function('!tables.some(Boolean)',timeout=25000)
 openShop(True);pick(0)
 p.locator('#storePiece').tap()
 assert p.evaluate('cash===29&&tables.length===2&&served===11&&valid(gameData())&&walk(368,530)')
 assert not errors,errors
 print('Third table, seating and three simultaneous orders PASS')
 b.close()
