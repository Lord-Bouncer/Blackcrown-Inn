"""Barrel footprint, render proportions, rotation and v5 migration."""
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
  p.touchscreen.tap(r['x']+a*r['width']/512,r['y']+(b-32)*r['height']/768)
 def snap(name):
  p.wait_for_timeout(200)
  p.screenshot(path=out/(name+'.png'))
 openShop();pick(1);move(320,464)
 for i in range(4):
  assert p.evaluate(f"""()=>{{
   const [w,h]=fixtureSize(plan),[,,a,b]=plan.r?angleCrops[1][plan.r%2?0:1]:catalog[1].crop;
   return plan.r==={i}&&!plan.error&&box(plan).join()==='288,352,400,464'&&Math.abs(w/h-a/b)<.01
  }}""")
  snap('barrel'+str(i))
  p.locator('#rotatePiece').tap()
 p.locator('#rotatePiece').tap()
 p.locator('#placePiece').tap()
 p.reload();p.wait_for_function('ready')
 assert p.evaluate("furniture[0].r===1&&cash===22&&valid(gameData())")
 assert p.evaluate("[304,336].every(a=>[416,448].every(b=>!walk(a,b)))")
 openShop(True);pick(0)
 p.locator('#gridSwitch').tap()
 move(12,420)
 assert p.locator('#placePiece').is_disabled()
 move(170,510)
 assert p.locator('#placePiece').is_disabled()
 move(323,463)
 for _ in range(4):
  p.locator('#rotatePiece').tap()
  assert p.evaluate('!plan.error&&sizeOf(plan).join()==="64,64"')
 p.locator('#cancelPiece').tap()
 assert p.evaluate("""()=>{
 const old={...gameData(),version:5,cash:15,furniture:[{id:1,u:416,v:464,r:0},{id:1,u:416,v:496,r:0}]};
 const d=upgrade(old);
 return valid(old)&&valid(d)&&d.version===11&&d.cash===15&&d.furniture.every(p=>p.u!==null)&&!overlap(...d.furniture.map(box))
 }""")
 assert not errors,errors
 print('Barrel four angles, collisions, grid, free mode, persistence and migration PASS')
 b.close()
