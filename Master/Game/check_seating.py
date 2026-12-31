"""Render all six seated guests in all orientations, plus a foreground occlusion check."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
out=Path(os.environ.get('SHOTS','/tmp/seating'))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto(os.environ.get('GAME_URL','http://127.0.0.1:3000/'),timeout=60000)
 p.wait_for_function('ready')
 p.evaluate("""()=>{
 task=5;served=10;cash=35;sales[0]=10;setLevel(1);changeScene(true);
 previewPiece(3,-1);$('#placePiece').click();
 const now=Date.now();Date.now=()=>now;
 for(let k=0;k<3;k++)admit(k,k+3,k*4,now-8000,true);
 cash-=13;x=436;y=564;
 }""")
 def snap(n):
  p.wait_for_timeout(200)
  p.screenshot(path=out/(n+'.png'))
 snap('foreground')
 p.evaluate('x=364;y=680;shift.minute=1260;displayClock()')
 snap('supper')
 for r in range(4):
  p.evaluate('r=>{starters[0]={id:4,u:160,v:r%2?560:496,r};installLayout()}',r)
  snap('night'+str(r))
 assert p.evaluate("""()=>{
 const sheet=document.createElement('canvas');sheet.width=960;sheet.height=960;
 const brush=sheet.getContext('2d');
 for(let r=0;r<4;r++){
  starters[0]={id:4,u:160,v:r%2?560:496,r};installLayout();
  for(let k=0;k<6;k++){
   tables[0].kind=k;
   drawHall(2000);
   const {sx,sy}=layout.points[0];
   brush.drawImage(map,(sx-44)*2,(sy-88)*2,176,252,k*160,r*240,158,238);
   const ts=tickets();
   if(ts.some(t=>ts.some(u=>u!==t&&overlap(t.rect,u.rect))))return false;
  }
 }
 let fail=0,n=0,seed=25;
 function rnd(max){seed=(1664525*seed+1013904223)>>>0;return Math.floor(max*seed/4294967296)}
 for(let j=0;j<50000;j++){
 const list=[4,5,3].map(id=>({id,u:64+rnd(13)*32,v:272+rnd(14)*32,r:rnd(4)}));
 if(list.some((q,i)=>!fitsFloor(q)||[...reserved,...list.slice(0,i).map(box)].some(b=>overlap(box(q),b))))continue;
 layout.points=list.map(tablePose);
 n++;
 const t=tickets();
 if(t.some(x=>t.some(y=>x!==y&&overlap(x.rect,y.rect)))){fail++}
 }
 if(n<1500||fail)return false;
 installLayout();
 document.body.append(sheet);sheet.id='poses';sheet.style='position:fixed;inset:0;z-index:100;width:960px;height:960px';return true
 }""")
 p.set_viewport_size(dict(width=960,height=960))
 p.locator('#poses').screenshot(path=out/'poses.png')
 assert not errors,errors
 print('24 seated poses, evening and layer checks PASS')
 b.close()
