"""Touch placement, rotation, reachability, save upgrade and illustrated panels."""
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
 for i,op in enumerate(["$('#ledger').click()","cook()","market()","shiftPanel()","tradePanel()"]):
  p.evaluate(op)
  assert p.evaluate(f"dlg.open&&dlg.dataset.scene==='{i}'&&dlg.scrollWidth<=dlg.clientWidth")
  snap(['book','fire','menu','day','trade'][i])
  p.evaluate('dlg.close()')
 openShop();pick(0)
 move(200,510)
 assert p.locator('#placePiece').is_disabled()
 move(8,405)
 assert p.locator('#placePiece').is_disabled()
 move(416,464)
 for i in range(4):p.locator('#rotatePiece').tap()
 assert p.evaluate('plan.r===0&&plan.u===416&&plan.v===464&&!plan.error')
 snap('grid')
 p.locator('#gridSwitch').tap()
 move(403,487)
 p.locator('#rotatePiece').tap()
 point=p.evaluate('[plan.u,plan.v]')
 assert abs(point[0]-403)<2 and abs(point[1]-503)<2,point
 snap('free')
 p.locator('#placePiece').tap()
 p.reload();p.wait_for_function('ready')
 assert p.evaluate('!snapGrid&&cash===20&&furniture[0].r===1&&valid(gameData())')
 assert p.evaluate('[furniture[0].u,furniture[0].v]')==point
 assert p.evaluate("valid({...gameData(),version:4,furniture:[{id:0,u:432,v:480}]})")
 openShop(True);pick(1)
 move(144,490)
 p.locator('#rotatePiece').tap()
 p.locator('#placePiece').tap()
 assert p.evaluate('starters[0].r===1&&valid(gameData())')
 assert p.evaluate("""layout.points.every(({route,seat,service})=>walk(...seat)&&walk(...service)&&route.every(([a,b],i)=>walk(a,b)&&(!i||a===route[i-1][0]||b===route[i-1][1])))""")
 p.evaluate("sit(true,0)")
 snap('vertical')
 openShop(True)
 assert p.locator('.goods button').nth(1).is_disabled()
 assert not errors,errors
 print('Illustrations, grid, walls, four turns, free positioning, migration and seating PASS')
 b.close()
