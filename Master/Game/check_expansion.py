"""Mobile touch flow through the upper floor and economic edge cases."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.environ.get('SHOTS','/tmp/expansion'))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
 for width,height in [(390,844),(320,568),(412,915)]:
  p=b.new_page(viewport=dict(width=width,height=height),is_mobile=True,has_touch=True)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.set_default_timeout(20000)
  p.goto(os.environ.get('GAME_URL','http://127.0.0.1:3000/'),timeout=60000)
  js=p.evaluate
  wait=p.wait_for_function
  wait('ready')
  def btn(s):p.locator('#'+s).tap()
  def choose(s):p.get_by_role('button',name=s,exact=True).tap()
  def tap(a,c):
   r=p.locator('#map').bounding_box()
   p.touchscreen.tap(r['x']+a*r['width']/512,r['y']+c*r['height']/768)
  def shot(name):
   p.wait_for_timeout(150)
   assert js('document.body.scrollWidth<=innerWidth&&(!dlg.open||dlg.scrollWidth<=dlg.clientWidth)')
   p.screenshot(path=out/f'{name}-{width}.png')
  def reload():
   p.reload();wait('ready')
   assert js('!protectSave&&valid(gameData())'),errors
  js('task=5;setLevel(1);cash=26;served=7;sales[0]=7;changeScene(true);estimate()')
  assert js("$('#ok').disabled")
  btn('back')
  js('cash=65;served=20;sales[0]=20;shift.minute=1200;saveGame()')
  tap(420,151);wait('dlg.open');shot('estimate')
  btn('back');assert js('cash===65&&!build')
  btn('ledger');choose('Смета Рудда');js('shift.minute=1200');btn('ok')
  assert js('cash===41&&build.left===360&&repairToday()===24')
  js('tickClock(400)');assert js('build.left===360')
  btn('ok');shot('builders');js('tickClock(90)')
  assert js("shift.mode==='closed'&&Math.abs(build.left-240)<1")
  reload()
  btn('clock');shot('report');btn('ok')
  assert js('shift.day===2&&repairToday()===0')
  js('tickClock(121)')
  assert js("level===2&&build.left===0&&cash===41&&valid(gameData())")
  js('changeScene(false)');shot('yard');tap(282,415);wait('inside')
  js('purchase([0]);tables[0].arrivedAt=Date.now()-1;cook()')
  btn('ok');assert js('cooked(tables[0])')
  tap(420,150);wait('upper===1');shot('landing');reload()
  assert js('upper===1&&cooked(tables[0])')
  tap(256,210);wait('upper===2')
  btn('seat');btn('ok');shot('purpose')
  choose('Мебель для комнаты');choose('Стеллаж припасов 6 сер.')
  tap(256,498);assert js('!!plan.error')
  tap(208,320);shot('grid');btn('placePiece')
  btn('seat');choose('Мебель для комнаты');choose('Малый ящик 3 сер.')
  tap(333,300);btn('placePiece')
  assert js('stockroom()&&capacity()===24&&cash===29&&valid(gameData())')
  reload();shot('room')
  assert js('upper===2&&stockroom()&&cooked(tables[0])')
  btn('leave');wait('upper===1');btn('leave');wait('!upper')
  assert js('x===420&&y===236')
  tap(214,496);wait('dlg.open')
  assert js('paid(tables[0])&&cash===35')
  btn('ok')
  js("""tables[0].departure=0;updateService();served+=30;sales[0]+=30;cash+=90;
   enterFloor(1);enterFloor(2);stock=Array(24).fill(0);cash-=72;saveGame()""")
  btn('ledger');choose('Мебель для комнаты');btn('ok')
  p.locator('.goods button').first.tap();btn('storePiece')
  assert js('!stockroom()&&capacity()===18&&stock.length===24&&valid(gameData())')
  reload()
  assert js('stock.length===24&&upper===2&&furniture[0].u===null')
  js('enterFloor(1);enterFloor(0);previewPiece(6,2);movePlan(208,400)')
  assert js('!plan.error'),js('plan.error')
  btn('placePiece')
  assert js('!furniture[0].room&&furniture[0].u!==null&&valid(gameData())')
  assert js("""()=>{const d=gameData();return !valid({...d,upper:9})&&!valid({...d,build:{...build,left:-1}})&&
  canAdd(6,Array(18).fill({id:0}))&&!canAdd(0,Array(18).fill({id:0}))}""")
  assert not errors,errors
  print(width,'PASS',flush=True)
  p.close()
 b.close()
