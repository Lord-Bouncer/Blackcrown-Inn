"""Mobile level picker, 18 seats, kitchen, individual receipts, bar & sandbox."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.environ.get('SHOTS','/tmp/interior13'));out.mkdir(exist_ok=True,parents=True)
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

  for i,name in enumerate(['I · Старый','II · Ремонт','III · Дуб','IV · Угол','V · Медь','VI · Резьба','VII · Герб','VIII · Корона'],1):
   if w!=390 and i!=8:continue
   levels();click('Интерьер · I–VIII');load(name);snap(f'look{i}')
   assert js('tier()')==i
   assert js("document.querySelector('#goal').getBoundingClientRect().bottom<=map.getBoundingClientRect().top+1&&document.body.scrollHeight<=innerHeight+1")
   print(w,i,flush=True)
  assert js('tickets().length===5&&tables.reduce((n,g)=>n+covers(g),bar.paid)===18')
  assert js('tickets().every((t,i,ts)=>ts.every(r=>t===r||!overlap(t.rect,r.rect)))')
  if w==390:
   ticket(3);wait('inKitchen&&dlg.open');snap('kitchen')
   click('Приготовить все · 5')
   p.reload();ready();assert js('inKitchen&&tables.every(cooked)')
   p.locator('#leave').tap();wait('!inKitchen');snap('ready')
   for i in (4,3,2,1,0):
    before=js('cash');amount=js('i=>menu(tables[i].item).total*covers(tables[i])',i)
    ticket(i);wait('dlg.open');assert js('cash')==before+amount
    assert js('valid(gameData())')
    p.locator('#ok').tap()
   assert js('served===26&&today()[0]===30')
  levels();load('II · Первый зал')
  js('let old=gameData();delete old.interior;writeSlot(old);ready=false')
  p.reload();ready()
  n=js('interior.pieces.length')
  assert n>=4
  js('decorShop(false)');snap('goods')
  p.get_by_role('button',name='Ковёр').first.tap();click('Купить · 8 сер.')
  tap(253,465);p.locator('#turn').tap();snap('move')
  p.locator('#fix').tap()
  assert js('valid(gameData())&&cash===33&&interior.pieces.at(-1).r===1')
  p.reload();ready()
  assert js('interior.pieces.length')==n+1
  js('decorShop()');p.get_by_role('button',name='Ковёр').first.tap();click('На склад')
  assert js('interior.pieces.at(-1).a===null')
  p.get_by_role('button',name='Ковёр').first.tap();click('Продать · 4 сер.');click('Продать')
  assert js('valid(gameData())&&cash===37')
  p.get_by_role('button',name='Первый серебряник').tap()
  assert not p.get_by_role('button',name='Продать').count()
  js('dlg.close()')
  p.locator('#guide').tap();load('Вернуться в основную игру')
  assert js('!testing&&localStorage.getItem(saveKey)')==original
  assert not errors,errors
  print(w,'PASS',flush=True)
  p.close()
 b.close()
