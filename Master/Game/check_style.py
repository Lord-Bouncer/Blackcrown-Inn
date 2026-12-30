"""Preview finishes without changing protected assets and restore v4 before decor."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.environ.get('SHOTS','/tmp/shop'))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=320,height=568),is_mobile=True,has_touch=True)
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
 p.evaluate("""()=>{let d=gameData();d.version=4;delete d.starters;delete d.snapGrid;delete d.decor;localStorage.setItem(saveKey,JSON.stringify(d));ready=false}""")
 p.reload();p.wait_for_function('ready')
 assert p.evaluate('decor.join()==="0,0"&&cash===29')
 def start():
  openShop()
  p.get_by_text('Отделка пола и стен',exact=True).tap()
 start()
 for i in range(4):
  p.locator('#floor').tap()
  for j in range(4):
   p.locator('#wall').tap()
   snap('style'+str(i)+str(j))
   assert p.evaluate('sample')==[(i+1)%4,(j+1)%4]
  assert p.evaluate('document.body.scrollWidth<=innerWidth&&document.body.scrollHeight<=innerHeight')
 p.locator('#floor').tap()
 p.locator('#cancelStyle').tap()
 assert p.evaluate('decor.join()==="0,0"')
 start()
 p.locator('#floor').tap()
 p.locator('#wall').tap()
 p.locator('#applyStyle').tap()
 p.reload();p.wait_for_function('ready')
 assert p.evaluate('decor.join()==="1,1"&&valid(gameData())&&cash===29')
 snap('ash')
 assert not errors,errors
 print('Finishes, cancel, storage and migration PASS')
 b.close()
