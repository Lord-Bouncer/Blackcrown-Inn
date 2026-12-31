"""Normal mode. Table III, repeat business, day rollover, route checks and reload."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.add_init_script('window.clock=Number(sessionStorage.clock)||1800000000000;Date.now=()=>window.clock')
 p.goto(os.environ.get('GAME_URL','http://127.0.0.1:3000/'),timeout=60000)
 p.wait_for_function('ready')
 p.evaluate("""()=>{
 function assert(ok,msg){if(!ok)throw Error(msg)}
 const baseline=gameData();delete baseline.bar;
 assert(valid(baseline),'old v12');
 task=5;served=40;sales[0]=40;cash=89;build={day:1,paid:24,left:0};
 furniture=[{id:3,u:416,v:560,r:0}];tables.push(null);installLayout();kitchenOpen=true;setLevel(2);changeScene(true);
 const advance=ms=>{clock+=ms;updateService();assert(valid(gameData()),'bad state '+clock)};
 function select(label){
  counterPanel();
  const btn=[...dlg.querySelectorAll('button.extra')].find(el=>el.textContent.startsWith(label));
  assert(btn&&!btn.disabled,'missing '+label);btn.click();
 }
 select('Стойка');advance(8000);
 for(let i=0;i<3;i++){select('Стол '+(i+1));advance(6000)}
 assert(tables.map(covers).join(',')==='4,4,2','counts');
 for(const [a,b] of [counterAisle(),...[1,3,4,5,6,8,10].map(i=>hallSpots[i].slice(3,5))]){
  const r=route(a,b);assert(r.every(([u,v])=>!seatBlocks(u,v)),'blocked');
  const end=r.at(-1)||[x,y];assert(Math.hypot(end[0]-a,end[1]-b)<8,'reach '+a+','+b);
 }
 assert(!valid({...gameData(),tables:tables.map(g=>({...g,party:20}))}),'bad size');
 enterKitchen();cook();dlg.querySelector('button.extra').click();exitKitchen();
 for(let i=0;i<3;i++){assert(cooked(tables[i]),'dish');serve(i);dlg.close()}
 stopEntry();advance(40000);
 assert(valid(gameData())&&shift.mode==='closed','close');
 for(let i=0;i<4;i++){
  nextDay();shift.vendor=i%2;shift.rate=i>>1;
  select('Стойка');advance(4500);stopEntry();advance(40000);
  assert(shift.mode==='closed'&&today()[0]===3,'bar day');
 }
 sessionStorage.clock=clock;saveGame();
 }""")
 p.reload();p.wait_for_function('ready')
 assert p.evaluate('!testing&&!protectSave&&bar.guests===15&&served===50&&valid(gameData())')
 assert not errors,errors
 print('Five shifts, normal save, 3 parties, 15 counter guests and routes PASS')
 b.close()
