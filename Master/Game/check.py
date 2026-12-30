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
  assert p.evaluate(js), (js,p.evaluate('[task,level,inside,cash,tables,served]'),errors)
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
 ok();check("inside && !tables.some(Boolean)")
 shot('hall')
 tap(3);ok();check("!tables.some(Boolean) && cash===5")
 tap(0,False);p.wait_for_function('sitting')
 reload();check('sitting && inside')
 p.locator('#seat').tap()
 tap(4);shot('purchase');ok()
 check("waiting(tables[0])&&cash===2")
 shot('guest')
 tap(4);ok();check('cash===2')
 tap(0);ok();check('!sitting && served===0')
 tap(3);ok();check("cooked(tables[0])")
 reload();check("inside && cooked(tables[0]) && cash===2")
 p.locator('#leave').tap()
 p.wait_for_function('!inside')
 reload();check("!inside && task===5 && cooked(tables[0])")
 tap(4,False);p.wait_for_function('inside')
 shot('carrying')
 tap(5);check("cash===8 && served===1 && paid(tables[0])")
 shot('paid');ok()
 tap(5);ok()
 reload();check("cash===8 && served===1")
 p.wait_for_function("!tables.some(Boolean)",timeout=12000)
 check('cash===8 && !sitting')
 p.locator('#ledger').tap();shot('ledger');ok()
 tap(4);ok();check("cash===5 && waiting(tables[0])")
 p.locator('#guide').tap()
 p.locator('#reset').tap()
 p.locator('#back').tap()
 check('served===1')
 p.locator('#guide').tap()
 p.locator('#reset').tap()
 with p.expect_navigation():ok()
 p.wait_for_function('ready')
 check("task===0 && !inside && cash===0 && served===0 && !tables.some(Boolean)")
 assert not errors,errors
 print(url,'PASS')
 b.close()
