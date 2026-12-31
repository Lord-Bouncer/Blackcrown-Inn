"""Invitation queue, carried inventory, desk ownership, repeat payments and day change."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
out=Path(os.environ.get('SHOTS','/tmp/district'))
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
 for width,height in [(390,844),(320,568),(412,915)]:
  p=b.new_page(viewport=dict(width=width,height=height),is_mobile=True,has_touch=True)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.set_default_timeout(30000)
  p.add_init_script('window.clock=Number(sessionStorage.clock)||1800000000000;Date.now=()=>window.clock')
  p.goto(os.environ.get('GAME_URL','http://127.0.0.1:3000/'),timeout=60000)
  js=p.evaluate
  wait=p.wait_for_function
  wait('ready')
  def btn(s):p.locator('#'+s).tap()
  def snap(s):
   p.wait_for_timeout(150)
   assert js('document.body.scrollWidth<=innerWidth&&(!dlg.open||dlg.scrollWidth<=dlg.clientWidth)')
   p.screenshot(path=out/f'{s}-{width}.png')
  def advance(n):js('n=>{clock+=n;sessionStorage.clock=clock;updateService()}',n)
  def reload():
   p.reload();wait('ready')
   assert js('valid(gameData())&&!protectSave')
  def board():
   r=p.locator('#map').bounding_box()
   p.touchscreen.tap(r['x']+122*r['width']/512,r['y']+100*r['height']/768)
   wait("dlg.open&&!!document.querySelector('.requests')")
  def pick(i):p.locator('.requests button').nth(i).tap()
  js('task=5;setLevel(1);cash=11;served=2;sales[0]=2;changeScene(true);notices()')
  assert js('!dlg.open')
  js('cash=35;served=10;sales[0]=10;saveGame()')
  assert js("""()=>{const d=gameData();d.version=7;delete d.district;
  return valid(d)&&upgrade(d).district.tips===0&&!valid({...gameData(),district:{tips:2,done:[]}})}""")
  board();snap('board');pick(0);snap('invite');btn('back')
  assert js('cash===35&&!tables.some(Boolean)')
  pick(0);btn('ok');advance(1400);snap('arriving')
  assert js('cash===32&&tables[0].invited&&tables[0].kind===3')
  reload();advance(4000)
  board();pick(1);btn('ok');advance(4300);snap('guests')
  board()
  assert js("Array.from(dlg.querySelectorAll('.requests button')).every(b=>b.disabled)")
  btn('ok')
  def dispatch(i):
   btn('ledger')
   p.locator('.orderRoute').nth(i).tap()
   wait('dlg.open')
  dispatch(1)
  assert js("$('#heading').textContent==='Жаркое'")
  btn('back')
  dispatch(0);btn('ok');reload()
  btn('ledger');snap('route')
  assert p.locator('.orderRoute').nth(1).is_disabled()
  p.locator('.orderRoute').first.tap();wait('dlg.open')
  snap('tip');btn('ok')
  js('serve(0)');btn('ok')
  assert js('cash===34&&earnedToday()===2&&valid(gameData())')
  js('cook()');btn('ok');js('serve(1)');btn('ok')
  advance(15000)
  assert js('cash===47&&earnedToday()===4&&valid(gameData())')
  board()
  js('stock.push(8);cash-=4;shift.vendor=1;shift.rate=1;refreshNotices()')
  pick(2);assert js("$('#ok').textContent.includes('Из запаса')")
  btn('ok');advance(6000);snap('guard')
  assert js('tables[0].item===8&&cash===43&&!stock.length')
  js('stopEntry();cook()');btn('ok');js('serve(0)');btn('ok')
  advance(10000);reload()
  assert js("cash===53&&district.tips===6&&shift.mode==='closed'&&shift.history[0][5]===6")
  btn('clock');snap('report');btn('ok')
  assert js('shift.day===2&&earnedToday()===0&&district.tips===6&&valid(gameData())')
  board();snap('tomorrow');btn('ok')
  assert not errors,errors
  print(width,'District PASS',flush=True)
  p.close()
 b.close()
