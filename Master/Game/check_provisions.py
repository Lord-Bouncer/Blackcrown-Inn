"""Bulk purchase through touch UI, save migration, two days, full repair cycle and routes."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.environ.get('SHOTS','/tmp/sup10'))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
 errors=[]
 for w,h in [(320,568),(390,844),(412,915)]:
  p=b.new_page(viewport=dict(width=w,height=h),is_mobile=True,has_touch=True)
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.set_default_timeout(60000)
  p.add_init_script('window.clock=Number(sessionStorage.clock)||1800000000000;Date.now=()=>window.clock')
  p.goto(os.environ.get('GAME_URL','http://127.0.0.1:3000/'),timeout=90000)
  js=p.evaluate
  def reload():
   p.reload();p.wait_for_function('ready')
   assert js('!protectSave&&valid(gameData())')
  def shot(name):
   p.wait_for_timeout(170)
   p.screenshot(path=out/f'{name}-{w}.png')
   if js('dlg.open'):
    size=js('[dlg.scrollWidth-dlg.clientWidth,dlg.scrollHeight-dlg.clientHeight]')
    if max(size)>1:errors.append((w,name,size))
  def choose(name):p.get_by_role('button',name=name,exact=True).tap()
  p.wait_for_function('ready')
  js("""()=>{
   task=5;cash=95;served=30;sales[0]=30;setLevel(1);changeScene(true);
   const d=gameData();delete d.store;d.version=10;
   ready=false;localStorage.setItem(saveKey,JSON.stringify(d))
  }""")
  reload();shot('worn')
  assert js('reserveSilver({...store,bins:[0,0,0,18,0,0]})===4&&reserveSilver({...store,bins:[0,0,0,17,0,0]})===3')
  js("supplies()");shot('menu')
  p.locator('.bulk').tap()
  if w==320:
   choose('Добавить · Картофель');choose('Убрать · Картофель')
  choose('Пять · Картофель');choose('Пять · Морковь')
  shot('food');choose('Напитки')
  choose('Пять · Эль')
  shot('drinks')
  choose('Купить · 15 сер.')
  assert js("store.used===1&&portions()===4&&cash===80&&valid(gameData())")
  js('shift.vendor=1;shift.rate=1;saveGame()')
  reload()
  js("openLedger('chest')");shot('chest');js('dlg.close()')
  assert js("""()=>{
   for(let i=0;i<5;i++){
    clock+=6000;updateService();
    const k=tables.findIndex(waiting),g=tables[k];
    if(!g||g.item!==0||cash!==80+6*i)return false;
    cook(g);$('#ok').click();serve(k);$('#ok').click();
    clock+=14000;updateService();
    if(!valid(gameData()))return false;
    if(i===2){
     if(tables.some(Boolean)||portions()!==2||!rationed())return false;
     stopEntry();nextDay();
    }
   }
   sessionStorage.clock=clock;
   return cash===110&&!available()&&!shelves()&&shift.day===2&&store.used===2
  }""")
  js("estimate();$('#ok').click();dlg.close();tickClock(60)")
  assert js('repairStage()===1&&valid(gameData())'),js('[repairStage(),valid(gameData()),build,shift,store,dlg.open,cash,document.hidden]')
  shot('floor');js('tickClock(60)');shot('windows')
  js('tickClock(60)');shot('complete')
  assert js("repairStage()===3&&level===2&&valid(gameData())")
  assert js("""()=>{
   const before=cash;store=draftStore([0,0,1,1,0,0,1,0,0],5);
   cash-=storedCost(store);
   if(wish(3)!==1||rawOrder(1)!==28)return false;
   invite(3,shift.day);
   return !shelves()&&cash===before-6&&tables[0]?.item===28&&valid(gameData())&&
    !valid({...gameData(),store:null})&&!valid({...gameData(),store:{...store,bins:[-1,0,0,0,0,0]}})
  }"""),js('[wish(3),store,tables,cash]')
  assert js("""()=>{
   x=360;y=424;face=3;
   for(let i=0;i<80;i++){
    path=route(i%2?460:72,424);
    if(!path.length)return false;
    faceRoute();if(face!==(i%2?3:2))return false;
    x+=(i%2?1:-1)*1.3;
   }
   for(let i=0;i<150;i++){
    path=route((i*71)%512,(i*53)%768);
    if(path.some(([u,v])=>!walk(u,v)))return false;
   }
   return true
  }""")
  print(w,'bulk, delivery, v10, two shifts, repairs and turns',errors,flush=True)
  p.close()
 b.close()
 assert not errors,errors
