"""Visual states, direct touch orders, rotated furniture and receipt arithmetic."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.environ.get('SHOTS','/tmp/serving'))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
 for width,height in [(390,844),(320,568),(412,915)]:
  p=b.new_page(viewport=dict(width=width,height=height),has_touch=True,is_mobile=True)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.set_default_timeout(30000)
  p.goto(os.environ.get('GAME_URL','http://127.0.0.1:3000/'),timeout=60000)
  js=p.evaluate
  wait=p.wait_for_function
  wait('ready')
  def snap(name):
   p.wait_for_timeout(160)
   assert js('document.body.scrollWidth<=innerWidth&&(!dlg.open||dlg.scrollWidth<=dlg.clientWidth)')
   p.screenshot(path=out/f'{name}-{width}.png')
  def ticket(i):
   a,b=js('i=>{const t=tickets().find(t=>t.i===i);return [t.a,t.b]}',i)
   r=p.locator('#map').bounding_box()
   p.touchscreen.tap(r['x']+a*r['width']/512,r['y']+b*r['height']/768)
   wait('dlg.open')
  js("""()=>{
   task=5;served=10;cash=35;sales[0]=10;setLevel(1);changeScene(true);
   previewPiece(3,-1);$('#placePiece').click();
   window.testTime=Date.now();Date.now=()=>window.testTime;
   for(const k of [3,4,5]){invite(k,1);testTime+=6000;updateService()}
  }""")
  assert js('tables.every(waiting)&&valid(gameData())&&cash===10')
  snap('three')
  for angle in range(4):
   js('r=>{starters[0]={id:4,u:160,v:r%2?560:496,r};installLayout()}',angle)
   assert js('tickets().length===3&&tickets().every((t,i,all)=>all.every(u=>u===t||!overlap(t.rect,u.rect)))')
   if width==390:snap('angle'+str(angle))
  js('starters=originalTables();installLayout()')
  ticket(2)
  assert js("$('#heading').textContent==='Рыба'&&dlg.querySelectorAll('.kitchenTabs button').length===3")
  snap('kitchen')
  p.locator('.kitchenTabs button').nth(1).tap()
  assert js("$('#heading').textContent==='Жаркое'")
  p.locator('#ok').tap()
  assert js('cooked(tables[1])&&valid(gameData())')
  snap('tray')
  ticket(0)
  assert js('cash===10&&cooked(tables[1])')
  p.locator('#ok').tap()
  ticket(1)
  assert js("paid(tables[1])&&cash===23&&earnedToday()===2&&valid(gameData())&&$('#stats').textContent.includes('7 сер.')")
  snap('receipt')
  p.locator('#ok').tap()
  js('shift.minute=1260;displayClock();x=300;y=410')
  snap('evening')
  assert not errors,errors
  print(width,'touch, service and visual checks PASS',flush=True)
  p.close()
 b.close()
