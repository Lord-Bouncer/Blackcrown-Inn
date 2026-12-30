"""Exercise the guest lifecycle with a controlled wall clock, including v1 saves."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.environ.get('SHOTS','/tmp/visits'))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.add_init_script('window.testTime=1800000000000;Date.now=()=>window.testTime')
 p.goto(os.environ.get('GAME_URL','http://127.0.0.1:3000/'),timeout=60000)
 p.wait_for_function('ready')
 p.evaluate('task=5;cash=5;setLevel(1);changeScene(true);x=424;y=388;supplies()')
 p.locator('#ok').tap()
 assert p.evaluate("entering(tables[0])&&cash===2")
 def snap(ms,name):
  p.evaluate('ms=>window.testTime=1800000000000+ms',ms)
  p.wait_for_timeout(200)
  p.screenshot(path=out/(name+'.png'))
 snap(650,'enter')
 snap(1800,'walk')
 p.reload()
 p.wait_for_function('ready')
 assert p.evaluate("cash===2&&entering(tables[0])")
 snap(4000,'mug')
 snap(6000,'order')
 p.evaluate('cook()')
 p.locator('#ok').tap()
 p.evaluate('serve()')
 p.locator('#ok').tap()
 snap(12200,'leave')
 assert p.evaluate("cash===8 && served===1 && leaving(tables[0])")
 p.evaluate('serve()')
 p.locator('#ok').tap()
 snap(14600,'door')
 snap(15500,'empty')
 assert p.evaluate("cash===8 && served===1 && !tables.some(Boolean)")
 p.evaluate("""()=>{supplies();document.querySelector('#ok').click();const d=gameData();
 d.version=1;d.order='waiting';d.departure=0;delete d.arrivedAt;delete d.reserve;delete d.bundle;delete d.sales;localStorage.setItem(saveKey,JSON.stringify(d));ready=false}""")
 p.reload()
 p.wait_for_function('ready')
 assert p.evaluate("cash===5 && waiting(tables[0]) && !entering(tables[0]) && tables[0].item===0 && stock.length===0")
 assert not errors,errors
 print('Guest lifecycle and legacy save PASS')
 b.close()
