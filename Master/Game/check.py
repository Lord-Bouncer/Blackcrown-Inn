"""Run touch-only live smoke test in a clean browser context."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
url = os.environ.get('GAME_URL','http://127.0.0.1:3000/')
out = Path(os.environ.get('SHOTS','/tmp/blackcrown'))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 errors=[]
 p.on('pageerror',lambda err:errors.append(str(err)))
 p.set_default_timeout(10000)
 def check(js):
  assert p.evaluate(js), (js,p.evaluate('[task,level,inside,cash,order,served]'),errors)
 def shot(name):
  p.wait_for_timeout(200)
  p.screenshot(path=out/(name+'.png'))
 def reload():
  p.reload()
  p.wait_for_function('ready')
 def tap(i,dialog=True):
  a,c=p.evaluate(f'(inside?hallSpots:spots)[{i}].slice(1,3)')
  z=p.locator('#map').bounding_box()
  p.touchscreen.tap(z['x']+z['width']*a/512,z['y']+z['height']*c/768)
  if dialog:
   p.wait_for_selector('dialog[open]')
   print(p.inner_text('h2'),flush=True)
 def ok():
  p.locator('#ok').tap()
 assert p.goto(url,timeout=60000).ok
 p.wait_for_function('ready')
 check("task===0 && level===0 && !inside && !document.querySelector('nav,#visit,#compare') && document.querySelector('h1').innerText===titles[0]")
 shot('start')
 tap(4);ok();check('task===0&&!inside')
 for i in range(5):
  tap(i)
  if i==0:shot('brom')
  if i==2:
   p.locator('#back').tap()
   check('task===2 && cash===10')
   tap(2)
  ok()
  if i==1:reload();check('task===2 && cash===10')
 check('task===5&&level===1&&cash===5')
 ok();check("inside && order==='empty'")
 shot('hall')
 tap(3);ok();check("order==='empty' && cash===5")
 tap(0,False);p.wait_for_function('sitting')
 reload();check('sitting && inside')
 p.locator('#seat').tap()
 tap(4);shot('purchase');ok()
 check("order==='waiting'&&cash===2")
 shot('guest')
 tap(4);ok();check('cash===2')
 tap(0);ok();check('!sitting && served===0')
 tap(3);ok();check("order==='cooked'")
 reload();check("inside && order==='cooked' && cash===2")
 p.locator('#leave').tap()
 p.wait_for_function('!inside')
 reload();check("!inside && task===5 && order==='cooked'")
 tap(4,False);p.wait_for_function('inside')
 shot('carrying')
 tap(5);check("cash===8 && served===1 && order==='eating'")
 shot('paid');ok()
 tap(5);ok()
 reload();check("cash===8 && served===1")
 p.wait_for_function("order==='empty'",timeout=12000)
 check('cash===8 && !sitting')
 p.locator('#ledger').tap();shot('ledger');ok()
 tap(4);ok();check("cash===5 && order==='waiting'")
 p.locator('#guide').tap()
 p.locator('#reset').tap()
 p.locator('#back').tap()
 check('served===1')
 p.locator('#guide').tap()
 p.locator('#reset').tap()
 with p.expect_navigation():ok()
 p.wait_for_function('ready')
 check("task===0 && !inside && cash===0 && served===0 && order==='empty'")
 assert not errors,errors
 print(url,'PASS')
 b.close()
