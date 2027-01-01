"""Bar service in a test slot, from prepayment through close and reload."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os
out=Path(os.environ.get("SHOTS","/tmp/bar17"))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.add_init_script('window.clock=Number(sessionStorage.clock)||1800000000000;Date.now=()=>window.clock')
 js=p.evaluate
 def ready():
  p.wait_for_function('ready')
  assert js('valid(gameData())&&!protectSave'),errors
 def tap(label):p.get_by_role('button',name=label,exact=True).tap(timeout=4000)
 def step(ms):
  js('ms=>{clock+=ms;sessionStorage.clock=clock;updateService();updateService()}',ms)
  assert js('valid(gameData())'),js('bar')
 def snap(name):
  p.wait_for_timeout(150)
  p.screenshot(path=str(out/(name+'.png')))
 p.goto(os.getenv("GAME_URL","http://127.0.0.1:3000/"))
 ready()
 js('sessionStorage.setItem(sandboxKey,JSON.stringify({...gameData(),grant:0}))')
 p.reload();ready()
 with p.expect_navigation():js('trialStart(2)')
 ready()
 js('bromTalk()')
 tap('Компании и стойка')
 snap('groups')
 tap('Настроить стойку · 1–3 компании')
 tap('3 × 3 чел.')
 assert p.locator('#ok').is_disabled()
 tap('Квас')
 for w,h in [(320,568),(412,915),(390,844)]:
  p.set_viewport_size(dict(width=w,height=h))
  snap('bar-'+str(w))
  assert js('dlg.scrollWidth<=dlg.clientWidth+1')
 tap('Закупить за 9 сер.')
 assert js('cash===8&&bar.remaining===2&&valid(gameData())')
 js('shift.rate=1;shift.vendor=1;saveGame()')
 step(4500)
 assert js('cash===10&&bar.paid===1')
 p.reload();ready()
 step(5000);snap('kvass')
 assert js('cash===14&&bar.guests===3')
 js('enterFloor(1,true)')
 step(25000)
 assert js('upper===1&&bar.round===2&&bar.remaining===1&&bar.paid===0')
 step(8800)
 assert js('cash===20&&bar.guests===6')
 js('enterFloor(0,true);stopEntry()')
 assert js('cash===23&&bar.remaining===0&&bar.cost===6&&shift.mode==="closing"')
 step(40000)
 assert js('shift.mode==="closed"&&bar.guests===6')
 js('nextDay();bookBar(offer(0),3)')
 step(9000)
 assert js('cash===11&&today()[0]===3&&valid(gameData())')
 js('counterPanel()')
 snap('running')
 tap('Отменить следующие · вернуть 12 сер.')
 assert js('cash===23&&bar.remaining===0&&valid(gameData())')
 js('stopEntry()');step(40000)
 js('nextDay();shift.vendor=0;bookBar(offer(3),3)')
 for i in range(3):
  step(9000)
  assert js('bar.paid===3&&bar.round')==i+1
  step(26000)
 assert js('cash===41&&bar.guests===18&&today()[0]===9&&valid(gameData())')
 assert js('!valid({...gameData(),bar:{...bar,remaining:1}})')
 p.reload();ready()
 assert js('cash===41&&bar.round===3')
 assert not errors,errors
 print('Bar plan PASS')
 # No simultaneous entry while committing a purchase. Test expiry, too.
 js('stopEntry();nextDay();barPlan();purchase([0])')
 assert js('!tables.some(Boolean)&&stock.length===1')
 js('dlg.close();updateService();bookBar(offer(3),1)')
 assert js('tables[0]&&cash===38&&bar.day<shift.day&&dlg.open')
 js('dlg.close()')
 # Independent cases for 3/4 stools, every supplier, markup, drink and party count.
 assert js("""()=>{
   tables=[null,null];stock=[];store=emptyStore();grant=100;
   for(const preview of [3,8])for(const vendor of [0,1])for(const rate of [0,1]){
    for(const recipe of [0,3,6])for(const count of [1,2,3]){
     interior.preview=preview;bar=emptyBar();cash=117;shift={...firstDay(),vendor,rate};
     const n=barSeats(),item=offer(recipe),d=menu(item).drink;
     bookBar(item,count);
     if(!valid(gameData())||cash!==117-count*n*d.cost)throw Error('purchase');
     for(let round=1;round<=count;round++){
      clock+=10000;updateService();
      if(!valid(gameData())||bar.guests!==round*n||bar.paid!==n)throw Error('payment');
      if(round===1&&count===1&&recipe===3){
       const old={...bar};delete old.round;delete old.remaining;
       if(!valid({...gameData(),bar:old}))throw Error('legacy cider');
      }
      clock+=26000;updateService();
     }
     stopEntry();
     if(!valid(gameData())||shift.mode!=='closed'||cash!==117+n*count*(d.price-d.cost))throw Error('final');
    }
   }
   return true;
 }""")
 assert not errors,errors
 print('72 combinations, entry conflict and legacy saves PASS')
 # Reload in a normal isolated browser slot with no test grant.
 with p.expect_navigation():js('trialStart(2)')
 ready()
 js('''()=>{const d=gameData();delete d.grant;
  localStorage.setItem(saveKey,JSON.stringify(d));ready=false;sessionStorage.removeItem(sandboxKey)}''')
 p.reload();ready()
 assert not js('testing')
 js("bookBar(offer(6),3);openLedger('cash')")
 assert js("$('#stats').textContent.includes('Предоплата в закупках6 сер.')")
 snap('ledger')
 js("dlg.close();enterKitchen()")
 step(8000)
 p.reload();ready()
 assert js('inKitchen&&bar.guests===3&&bar.remaining===2')
 step(26000)
 assert js('inKitchen&&bar.round===2')
 step(8000)
 js("tickClock(500)")
 step(30000)
 p.reload();ready()
 assert js("shift.mode==='closed'&&cash===23&&bar.cost===6&&bar.remaining===0&&!testing")
 assert not errors,errors
 print('Campaign slot, kitchen and closing time PASS')
