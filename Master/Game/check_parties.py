"""Mobile level picker, 13 seats, kitchen, individual receipts, bar & sandbox."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.environ.get('SHOTS','/tmp/party13'));out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
 for w,h in [(320,568),(390,844),(412,915)]:
  p=b.new_page(viewport=dict(width=w,height=h),is_mobile=True,has_touch=True)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.set_default_timeout(45000)
  p.add_init_script('window.clock=Number(sessionStorage.clock)||1800000000000;Date.now=()=>window.clock')
  js=p.evaluate
  wait=p.wait_for_function
  def ready():
   wait('ready')
   assert js('!protectSave&&valid(gameData())'),errors
  def click(label):
   p.get_by_role('button',name=label,exact=True).tap()
  def load(label):
   with p.expect_navigation():click(label)
   ready()
  def snap(name):
   p.wait_for_timeout(140)
   p.screenshot(path=out/f'{name}-{w}.png')
   assert js('document.body.scrollWidth<=innerWidth&&(!dlg.open||dlg.scrollWidth<=dlg.clientWidth)')
  def levels():
   p.locator('#guide').tap();click('Уровень таверны')
  def tap(a,b):
   r=p.locator('#map').bounding_box()
   p.touchscreen.tap(r['x']+a*r['width']/512,r['y']+b*r['height']/768)
  def ticket(i):
   tap(*js('i=>{const t=tickets().find(t=>t.i===i);return [t.a,t.b]}',i))
  p.goto(os.environ.get('GAME_URL','http://127.0.0.1:3000/'))
  ready()
  js('saveGame()')
  original=js('localStorage.getItem(saveKey)')
  p.locator('#guide').tap();p.get_by_role('button',name='Читы').first.tap()
  load('Включить читы')
  if w==320:
   levels();load('I · Двор');assert js('!inside&&task===0')
   levels();load('III · После ремонта');assert js('level===2&&renovated()')
   levels();snap('levels');click('На площадку');assert js('upper===1')
   levels();click('В комнату');assert js('upper===2')
   levels();click('На кухню');assert js('inKitchen&&!upper')
   levels();load('II · Первый зал');assert js('level===1&&!renovated()&&!inKitchen')
  levels();load('Полная посадка');snap('hall')
  assert js('tickets().length===3&&tables.reduce((n,g)=>n+covers(g),bar.paid)===13')
  assert js('tickets().every((t,i,ts)=>ts.every(r=>t===r||!overlap(t.rect,r.rect)))')
  assert js('!valid({...gameData(),bar:{...bar,paid:8}})')
  print(w,'hall',flush=True)
  if w==390:
   ticket(0);wait('inKitchen&&dlg.open');snap('kitchen')
   click('Приготовить все · 3')
   p.reload();ready();assert js('inKitchen&&tables.every(cooked)')
   p.locator('#leave').tap();wait('!inKitchen');snap('ready')
   for i in (2,1,0):
    before=js('cash');amount=js('i=>menu(tables[i].item).total*covers(tables[i])',i)
    ticket(i);wait('dlg.open');assert js('cash')==before+amount
    assert js('valid(gameData())')
    snap(f'receipt{i}');p.locator('#ok').tap()
    js(f'serve({i});dlg.close()');assert js('cash')==before+amount
   assert js('served===22&&today()[0]===25')
   js('clock+=50000;updateService()');assert js('tables.every(t=>!t)')
   levels();load('III · После ремонта')
   tap(150,241);wait('dlg.open');click('Компании и стойка');snap('groups')
   p.get_by_role('button',name='Стойка · 3 сидра').tap()
   assert js('cash===11&&valid(gameData())')
   js('clock+=4500;sessionStorage.clock=clock;updateService()')
   assert js('cash===14&&bar.paid===1')
   p.reload();ready()
   js('clock+=3000;updateService();updateService()')
   assert js('cash===20&&bar.paid===3&&valid(gameData())')
   js('counterPanel()')
   p.get_by_role('button',name='Стол 1 · 4 чел.').tap()
   assert js('tables[0].party===4&&cash===8&&valid(gameData())')
   js('clock+=6000;updateService()');snap('four')
   js('cook();$("#ok").click();serve();dlg.close();stopEntry();clock+=50000;updateService()')
   assert js('cash===32&&shift.mode==="closed"&&valid(gameData())')
   js('nextDay()');assert js('today()[0]===0&&valid(gameData())')
  p.locator('#guide').tap();load('Вернуться в основную игру')
  assert js('!testing&&localStorage.getItem(saveKey)')==original
  assert not errors,errors
  print(w,'PASS',flush=True)
  p.close()
 b.close()
