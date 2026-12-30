"""Path sampling, side views, passage arrows, tray across scenes."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.environ.get('SHOTS','/tmp/angles'))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.set_default_timeout(30000)
 p.goto(os.environ.get('GAME_URL','http://127.0.0.1:3000/'),timeout=60000)
 p.wait_for_function('ready')
 js=p.evaluate
 js("task=5;served=30;cash=95;sales[0]=30;setLevel(1);changeScene(true);estimate();$('#ok').click();dlg.close();tickClock(181)")
 def snap(name):
  p.wait_for_timeout(200)
  p.screenshot(path=out/(name+'.png'))
 js('enterFloor(1)')
 snap('landing')
 js('enterFloor(2);previewPiece(6,-1);movePlan(208,320)')
 for r in range(4):
  assert js('!plan.error'),js('plan.error')
  snap('shelf'+str(r))
  p.locator('#rotatePiece').tap()
 js("movePlan(208,512)")
 assert js("!!plan.error")
 js("$('#cancelPiece').click();enterFloor(1);enterFloor(0)")
 assert js("""()=>{
 for(const r of [0,1,2,3]){
  starters[0]={id:4,u:160,v:r%2?560:496,r};
  installLayout();
  for(let i=0;i<2;i++){
   for(const reverse of [false,true]){
    for(let n=0;n<=200;n++){
     const pos=walkPosition(travel*n/200,reverse,i);
     if(!hallWalk(pos.left,pos.bottom))return false;
     x=pos.left;y=pos.bottom;passHero(pos,i);
     if(!hallWalk(pos.left,pos.bottom))return false;
    }
   }
  }
 }
 return true
 }""")
 js('x=360;y=640;purchase([0]);tables[0].arrivedAt=Date.now()-4000')
 snap('guest')
 js("cook();$('#ok').click();enterFloor(1);enterFloor(2)")
 snap('tray')
 js('enterFloor(1);enterFloor(0)')
 snap('return')
 assert js("cooked(tables[0])&&valid(gameData())&&ctx.textAlign!=='center'")
 assert not errors,errors
 print('Four shelf angles, passage checks and 3216 visitor path samples PASS')
 b.close()
