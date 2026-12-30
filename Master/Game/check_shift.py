"""Calendar, night, carryover and historical cash vs. profit, starting with v3 stock."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.environ.get('SHOTS','/tmp/shifts'))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=320,height=568),is_mobile=True,has_touch=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.set_default_timeout(16000)
 p.goto(os.environ.get('GAME_URL','http://127.0.0.1:3000/'),timeout=60000)
 p.wait_for_function('ready')
 p.evaluate("""()=>{const d={version:3,task:5,inside:true,x:364,y:680,face:1,sitting:false,chair:0,
 hints:true,cash:2,served:2,tables:[null,null],stock:[0,0,0],sales:[2,0,0,0,0,0,0,0,0]};
 localStorage.setItem(saveKey,JSON.stringify(d));ready=false}""")
 def reload():
  p.reload();p.wait_for_function('ready');assert p.evaluate('valid(gameData())')
 def ok():p.locator('#ok').tap()
 def shot(name):
  p.wait_for_timeout(200)
  p.screenshot(path=out/(name+'.png'))
  assert p.evaluate('document.body.scrollHeight<=innerHeight&&document.body.scrollWidth<=innerWidth')
 reload()
 p.wait_for_function('tables.every(g=>g&&!entering(g))')
 p.evaluate('tickClock(390)')
 shot('night')
 p.locator('#clock').tap()
 before=p.evaluate('shift.minute')
 p.evaluate('tickClock(300)')
 assert p.evaluate('shift.minute')==before
 p.locator('#back').tap()
 p.evaluate('tickClock(60)')
 assert p.evaluate("shift.mode==='closing'&&stock.length===1")
 for i in [0,1]:
  p.evaluate('cook()');ok()
  p.evaluate(f'serve({i})');ok()
 p.evaluate('tables.forEach(g=>g.departure=Date.now()-1);updateService()')
 assert p.evaluate("shift.mode==='closed'&&stock.length===1&&cash===14&&shift.history.length===1")
 reload()
 p.locator('#clock').tap()
 shot('report')
 ok()
 assert p.evaluate("shift.day===2&&shift.mode==='open'&&tables[0]&&stock.length===0")
 p.wait_for_function('!entering(tables[0])')
 p.evaluate('cook()');ok();p.evaluate('serve(0)');ok()
 p.evaluate('tables[0].departure=Date.now()-1;updateService()')
 p.locator('#clock').tap();ok();ok()
 assert p.evaluate("shift.mode==='closed'&&shift.history.length===2&&valid(gameData())")
 assert p.evaluate('today()')==[1,6,0,3]
 p.get_by_text('История смен',exact=True).tap()
 shot('history')
 assert not errors,errors
 print('Shift, overnight stock, v3 migration and accounting PASS')
 b.close()
