"""Touch test from a v11 hall, save with two cooked dishes and deliver in reverse order."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.environ.get('SHOTS','/tmp/kit11'))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
 for w,h in [(320,568),(390,844),(412,915)]:
  p=b.new_page(viewport=dict(width=w,height=h),is_mobile=True,has_touch=True)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.set_default_timeout(90000)
  p.add_init_script('window.clock=Number(sessionStorage.clock)||1800000000000;Date.now=()=>window.clock')
  js=p.evaluate
  wait=p.wait_for_function
  def shot(name):
   p.wait_for_timeout(240)
   p.screenshot(path=out/f'{name}-{w}.png')
   assert js('!dlg.open||(dlg.scrollWidth<=dlg.clientWidth&&dlg.scrollHeight<=dlg.clientHeight+1)'),name
  def tap(a,b):
   r=p.locator('#map').bounding_box()
   p.touchscreen.tap(r['x']+a*r['width']/512,r['y']+b*r['height']/768)
  def reload():
   p.reload();wait('ready');assert js('valid(gameData())&&!protectSave')
  def ticket(i):
   tap(*js('i=>{const t=tickets().find(t=>t.i===i);return [t.a,t.b]}',i))
  p.goto(os.environ.get('GAME_URL','http://127.0.0.1:3000/'))
  wait('ready')
  js("""()=>{
   task=5;served=4;sales[0]=4;cash=17;setLevel(1);changeScene(true);
   const d=gameData();d.version=11;delete d.kitchenOpen;delete d.inKitchen;
   ready=false;localStorage.setItem(saveKey,JSON.stringify(d))
  }""")
  reload();shot('entrance')
  tap(45,372);wait('dlg.open');shot('open')
  p.locator('#ok').tap();wait('inKitchen');shot('room')
  assert js('valid(gameData())&&cash===17&&!valid({...gameData(),upper:1})')
  tap(245,526);wait('dlg.open');shot('recipes');p.locator('#back').tap()
  tap(90,130);wait('dlg.open');assert js("!$('#market').hidden")
  js("dlg.close();purchase([0,1]);clock+=7500;updateService();clock+=7500;sessionStorage.clock=clock;updateService()")
  assert js('tables.every(waiting)&&cash===9')
  p.locator('#leave').tap();wait('!inKitchen');shot('hall')
  ticket(1);wait('inKitchen&&dlg.open');shot('batch')
  assert js("$('#heading').textContent==='Жаркое'")
  p.get_by_role('button',name='Приготовить все · 2').tap()
  assert js('tables.every(cooked)&&valid(gameData())')
  reload();assert js('inKitchen&&tables.every(cooked)')
  tap(410,170);wait('dlg.open');shot('pass');p.locator('#ok').tap()
  wait('!inKitchen');shot('tray')
  for i in [1,0]:
   ticket(i);wait('dlg.open');assert js(f'paid(tables[{i}])')
   p.locator('#ok').tap()
  assert js('served===6&&cash===24&&valid(gameData())')
  if w==320:
   js("""()=>{
    clock+=30000;updateService();
    furniture.push({id:3,u:416,v:560,r:0});cash-=12;tables.push(null);installLayout();
    purchase([0,1,2]);for(let i=0;i<3;i++){clock+=6000;updateService()}
    sessionStorage.clock=clock;openLedger('tables')
   }""")
   p.locator('.orderRoute').last.tap();wait('inKitchen&&dlg.open')
   assert js("$('#heading').textContent==='Рыба'")
   shot('three')
   p.get_by_role('button',name='Приготовить все · 3').tap()
   assert js('valid(gameData())&&tables.every(cooked)&&cash===0')
   js("openLedger('tables')")
   p.locator('.orderRoute').last.tap();wait('!inKitchen&&dlg.open')
   assert js('paid(tables[2])&&tables.filter(cooked).length===2&&valid(gameData())')
  assert not errors,errors
  print(w,'Kitchen PASS',flush=True)
  p.close()
 b.close()
