"""Buy, store, replace, test collisions and ensure that cancelled previews are free."""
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
  p.touchscreen.tap(r['x']+a*r['width']/512,r['y']+(b-p.evaluate("sizeOf(plan)[1]")/2)*r['height']/768)
 def snap(name):
  p.wait_for_timeout(200)
  p.screenshot(path=out/(name+'.png'))
 openShop();snap('catalog');pick(0)
 move(416,464);snap('placing')
 p.locator('#cancelPiece').tap()
 assert p.evaluate('cash===29&&!furniture.length&&!plan')
 for i,(u,v) in enumerate([(416,464),(416,592),(192,432)]):
  openShop();pick(i);move(u,v)
  assert p.evaluate(f'plan.u==={u}&&plan.v==={v}')
  p.locator('#placePiece').tap()
 assert p.evaluate('cash===7&&furniture.length===3&&valid(gameData())')
 p.reload();p.wait_for_function('ready')
 snap('furnished')
 assert p.evaluate('!walk(416,454)&&!walk(416,582)&&cash===7&&furniture.length===3')
 assert p.evaluate("""()=>hallSpots.slice(0,9).every(([,a,b,u,v])=>{
  const last=route(u,v).at(-1);return last&&last[0]===u&&last[1]===v
 })""")
 openShop(True);pick(0);p.locator('#storePiece').tap()
 assert p.evaluate('cash===7&&walk(416,454)&&furniture[0].u===null')
 openShop(True);pick(0);move(416,464);p.locator('#placePiece').tap()
 assert p.evaluate('cash===7&&!walk(416,454)&&valid(gameData())')
 openShop();pick(2)
 assert p.locator('#placePiece').is_disabled()
 p.locator('#cancelPiece').tap()
 assert not errors,errors
 print('Furniture preview, storage, placement, balance, collision and routes PASS')
 b.close()
