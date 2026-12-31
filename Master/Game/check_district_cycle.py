"""Nine days of all recipes, scarce funds, repeat invitations, migration and cash history."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=360,height=800),is_mobile=True,has_touch=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto(os.environ.get('GAME_URL','http://127.0.0.1:3000/'),timeout=60000)
 p.wait_for_function('ready')
 result=p.evaluate("""()=>{
 const check=(v,msg)=>{if(!v)throw Error(msg)};
 const ok=()=>{check(dlg.open&&!$('#ok').disabled,'Missing action');$('#ok').click()};
 for(let i=0;i<5;i++){interact(i);ok()}
 ok();
 let now=Date.now();Date.now=()=>now;
 const advance=n=>{now+=n;updateService()};
 for(let n=0;n<3;n++){
  supplies();ok();advance(6000);cook();ok();serve(0);ok();advance(11000);
 }
 check(cash===14&&served===3,'opening');
 const seen=[new Set(),new Set(),new Set()];
 cash=0;invite(3,1);check(!tables[0]&&cash===0,'debt');dlg.close();cash=14;
 for(let d=1;d<=9;d++){
  shift.rate=d%2;shift.vendor=(d>>1)%2;
  for(let k=3;k<=5;k++){
   const before=cash,{quote,item}=invitation(k);
   seen[k-3].add(item%9);
   invite(k,d);invite(k,d);dlg.close();
   check(cash===before-quote.cost&&!tables[1]&&valid(gameData()),'repeat');
   advance(5000);cook();ok();serve(0);ok();
   check(cash===before+quote.total-quote.cost+2&&valid(gameData()),'payment');
   advance(12000);
   invite(k,d);dlg.close();
   check(!tables[0]&&valid(gameData()),'completed');
  }
  stopEntry();check(shift.history[0][5]===6,'history');nextDay();
  invite(3,d);check(!tables[0]&&valid(gameData()),'expired');
 }
 saveGame();
 return [...seen.map(s=>s.size),district.tips,shift.history.length,served]
 }""")
 assert result==[9,9,9,54,7,30],result
 p.reload();p.wait_for_function('ready')
 assert p.evaluate("!protectSave&&district.tips===54&&shift.day===10&&valid(gameData())")
 assert not errors,errors
 print('Nine days, 27 invitations, 54 tips and reload PASS')
 b.close()
