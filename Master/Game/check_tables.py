"""Touch controls for two simultaneous orders starting from a v2 save."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.environ.get('SHOTS','/tmp/tables'))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.set_default_timeout(20000)
 p.goto(os.environ.get('GAME_URL','http://127.0.0.1:3000/'),timeout=60000)
 p.wait_for_function('ready')
 p.evaluate("""()=>{const d={version:2,task:5,inside:true,x:364,y:680,face:1,sitting:false,
 hints:true,cash:8,served:1,bundle:0,reserve:0,sales:[0,0,0],order:'empty',departure:0};
 localStorage.setItem(saveKey,JSON.stringify(d));ready=false}""")
 p.reload()
 p.wait_for_function('ready')
 def tap(x,y,dialog=True):
  rect=p.locator('#map').bounding_box()
  p.touchscreen.tap(rect['x']+rect['width']*x/512,rect['y']+rect['height']*y/768)
  if dialog:p.wait_for_selector('dialog[open]')
 def ok():p.locator('#ok').tap()
 tap(*p.evaluate("layout.points.map(p=>[p.sx,p.sy])[1]"),False)
 p.wait_for_function('sitting&&chair===1')
 p.locator('#seat').tap()
 tap(427,336)
 p.get_by_role('button',name='Дуэт').tap()
 ok()
 p.wait_for_function('tables.every(g=>g&&Date.now()>g.arrivedAt+pour)')
 assert p.evaluate('cash===1&&tables[0].kind===1&&tables[1].kind===2')
 p.screenshot(path=out/'two-tables.png')
 tap(312,190)
 p.locator('#otherOrder').tap()
 ok()
 tap(*p.evaluate("tickets().map(t=>[t.a,t.b])[0]"))
 assert p.evaluate('cash===1&&cooked(tables[1])')
 ok()
 tap(*p.evaluate("tickets().map(t=>[t.a,t.b])[1]"))
 assert p.evaluate('cash===9&&paid(tables[1])')
 ok()
 tap(312,190)
 assert not p.locator('#otherOrder').count()
 ok()
 tap(*p.evaluate("layout.points.map(p=>[p.tx,p.ty])[0]"))
 assert p.evaluate('cash===15&&served===3&&valid(gameData())')
 ok()
 p.wait_for_function('!tables.some(Boolean)')
 assert not errors,errors
 print('Two tables via touch PASS')
 b.close()
