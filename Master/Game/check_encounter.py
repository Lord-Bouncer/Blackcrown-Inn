"""Story event at closing time, earned from the prologue and triggered upstairs."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.set_default_timeout(30000)
 p.goto(os.environ.get('GAME_URL','http://127.0.0.1:3000/'),timeout=60000)
 p.wait_for_function('ready')
 result=p.evaluate("""()=>{
 const ok=()=>{if(!dlg.open||$('#ok').disabled)throw Error('Missing action');$('#ok').click()};
 for(let i=0;i<5;i++){interact(i);ok()}
 ok();
 const start=Date.now();let now=start;Date.now=()=>now;
 for(let i=0;i<11;i++){
  supplies();ok();now+=7000;updateService();cook();ok();serve(0);ok();
  now+=12000;updateService();
  if(!valid(gameData())||cash!==5+3*(i+1))throw Error('Payment '+i);
 }
 hallAction(6);ok();ok();
 tickClock(180);hallAction(6);upperAction(1);roomPanel();ok();dlg.close();
 for(const id of [6,7]){
  previewPiece(id,-1);movePlan(id===6?208:336,320);
  $('#placePiece').click();
 }
 Date.now=()=>start;
 saveGame();return [level,upper,served,cash,capacity(),valid(gameData())];
 }""")
 assert result==[2,2,11,5,24,True],result
 p.reload();p.wait_for_function('ready')
 assert p.evaluate("!protectSave&&stockroom()&&level===2&&served===11&&cash===5&&valid(gameData())")
 assert not errors,errors
 p.evaluate("tickClock(125);shiftPanel()")
 def ok():p.locator('#ok').tap()
 ok();ok()
 assert p.evaluate("due()&&upper===2&&$('#ok').textContent.includes('Стук')")
 ok()
 p.wait_for_function("legacy.stage==='intro'&&dlg.open&&!upper")
 for n in range(5):ok()
 assert p.evaluate("legacy.stage==='choice'&&valid(gameData())")
 p.evaluate("$('#ok').click();$('#ok').click()")
 assert p.evaluate("!legacy.path&&dlg.open")
 p.get_by_role('button',name='Вернуться к выбору').tap()
 p.get_by_role('button',name='Впусти свидетеля без записи.').tap()
 ok();ok()
 assert p.evaluate("legacy.path==='shadow'&&!legacy.personal")
 p.locator('#ledger').tap()
 p.get_by_role('button',name='Веспера · Старые знакомые').tap()
 p.get_by_role('button',name='Поговорить наедине').tap()
 ok();ok()
 assert p.evaluate("legacy.personal==='tea'&&legacy.path==='shadow'&&valid(gameData())")
 p.reload();p.wait_for_function('ready')
 assert p.evaluate("legacy.personal==='tea'&&legacy.path==='shadow'&&!protectSave")
 assert not errors,errors
 print('Earned encounter, upstairs, double tap protection and personal choice PASS')
 b.close()
