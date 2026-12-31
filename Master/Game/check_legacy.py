"""Both branches from a version 8 save. Test evening, delay, lock, private dialogue and clues."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
out=Path(os.environ.get('SHOTS','/tmp/legacy07'))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
 for width,height,route in [(390,844,'law'),(320,568,'shadow'),(412,915,'law')]:
  p=b.new_page(viewport=dict(width=width,height=height),has_touch=True,is_mobile=True)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.set_default_timeout(25000)
  p.goto(os.environ.get('GAME_URL','http://127.0.0.1:3000/'),timeout=60000)
  wait=p.wait_for_function
  js=p.evaluate
  def ok():p.locator('#ok').tap()
  def choose(s):p.get_by_role('button',name=s,exact=True).tap()
  def snap(s):
   p.wait_for_timeout(120)
   assert js('document.body.scrollWidth<=innerWidth&&(!dlg.open||dlg.scrollWidth<=dlg.clientWidth)')
   p.screenshot(path=out/f'{s}-{width}.png')
  def reload():
   p.reload();wait('ready')
   assert js('valid(gameData())&&!protectSave'),errors
  def talk():
   r=p.locator('#map').bounding_box()
   p.touchscreen.tap(r['x']+92*r['width']/512,r['y']+235*r['height']/768)
   wait('dlg.open')
  wait('ready')
  assert js("""()=>{
   task=5;served=12;sales[0]=12;cash=41;setLevel(1);changeScene(true);
   shift.minute=1120;stopEntry();if(due())return false;
   nextDay();estimate();$('#ok').click();dlg.close();tickClock(181);
   shift.minute=1079;stopEntry();if(due())return false;
   nextDay();shift.minute=1080;stopEntry();
   sales[0]=9;if(due())return false;sales[0]=12;
   const d=gameData();d.version=8;delete d.legacy;
   localStorage.setItem(saveKey,JSON.stringify(d));ready=false;
   return valid(d)&&due()
  }""")
  reload()
  wait("legacy.stage==='arrival'")
  p.wait_for_timeout(780);snap('enter')
  wait("dlg.open&&legacy.stage==='intro'")
  snap('brom');ok();snap('elf')
  if route=='law':ok()
  else:choose('Ты знаешь, где мой дядя?')
  ok();ok();ok();snap('choice')
  ok();assert js("$('#ok').disabled");snap('warning');choose('Вернуться к выбору')
  choose('Мне нужно время подумать');ok()
  reload();snap('hall');talk();choose('Поговорить наедине');snap('private')
  if route=='law':ok()
  else:choose('Посидим немного в тишине?')
  snap('memory')
  ok();ok()
  if route=='law':ok()
  else:choose('Впусти свидетеля без записи.')
  snap('confirm');ok();snap('quest');ok()
  reload()
  assert js("legacy.path")==route and js("legacy.stage==='work'&&legacy.personal!==null")
  js("confirmPath(legacy.path==='law'?'shadow':'law')")
  ok()
  assert js('legacy.path')==route
  if route=='law':
   p.locator('#clock').tap();ok()
   js("invite(4,shift.day);tables[0].arrivedAt=Date.now()-1;cook()");ok()
   js('serve(0)');ok()
   js("shift.minute=1100;stopEntry();tables[0].departure=0;updateService()")
  else:
   js('hallAction(2)');choose('Спросить о чёрной короне');snap('word');ok()
   choose('Позже')
  assert js("legacy.stage==='meeting'&&valid(gameData())")
  reload();talk();ok();snap('meeting');ok();snap('clue');ok();ok();choose('В зал')
  reload()
  assert js("legacy.stage==='done'&&legacy.personal!==null&&valid(gameData())")
  assert js("!valid({...gameData(),legacy:{...legacy,path:null}})")
  talk();choose('Поговорить наедине')
  assert js("$('#speech').textContent.toLowerCase().includes(legacy.personal==='tea'?'на двоих':'рядом')")
  snap('recall')
  assert not errors,errors
  print(width,route,'PASS',flush=True)
  p.close()
 b.close()
