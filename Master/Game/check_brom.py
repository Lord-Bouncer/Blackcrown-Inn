"""Render the work cycle and check opaque coverage down both boots."""
from playwright.sync_api import sync_playwright
import base64,os
from pathlib import Path
out=Path(os.environ.get('SHOTS','/tmp/brom-poses'))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True)
 js=p.evaluate
 p.goto(os.getenv("GAME_URL","http://127.0.0.1:3000/"))
 p.wait_for_function('ready')
 js('sessionStorage.setItem(sandboxKey,JSON.stringify({...gameData(),grant:0}))')
 p.reload();p.wait_for_function('ready')
 js('requestAnimationFrame=()=>0;switchSlot=d=>window.preset=d;Date.now=()=>window.tick')
 for n in range(1,9):
  data=js('''n=>{
    window.tick=1800000000000;trialStart(n>2?2:1,n);
    ({task,served,shift,inside,interior,build,kitchenOpen,starters,tables,bar,furniture,x,y}=preset);
    bar=emptyBar();tables.fill(null);installLayout();setLevel(n>2?2:1);syncGifts();
    const start=1800000000000-1800000000000%22600;
    for(const mode of ['idle','service']){
     if(mode==='service')bar={...emptyBar(),day:shift.day,start};
     const t=start+(mode==='idle'?7900:640);
     const {a,feet,pose}=bromPose(t);
     if(pose!==2||feet>=244||feet<217)throw Error('Shelf position');
     ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,512,768);
     drawBartender(t);
     for(const side of [-1,1]){
      const x=a+side*10;
      for(let y=feet-21;y<=feet-4;y++){
       const line=ctx.getImageData(2*x-5,2*y,10,1).data;
       if(!line.some((alpha,i)=>i%4===3&&alpha>235))throw Error('Missing leg at '+y);
      }
     }
     if(mode==='service'){
      for(let j=0;j<barSeats();j++){
       if(barX(j)<65||barX(j)>225||counterSurface>262||counterSurface<249)throw Error('Cup outside bar');
      }
     }
    }
    bar=emptyBar();
    const sheet=document.createElement('canvas');sheet.width=5*226;sheet.height=2*230;
    const c=sheet.getContext('2d');
    [1000,5500,7000,7200,7900,9400,9700,14200,18900,20100].forEach((time,i)=>{
     tick=1800000000000-1800000000000%22600+time;
     if(i===8)tables[0]={kind:0,item:0,arrivedAt:tick-5000,state:'waiting'};
     if(i===9)bar={...emptyBar(),day:shift.day,start:tick-4200,paid:1};
     ctx.setTransform(2,0,0,2,0,0);drawHall(time);
     c.drawImage(map,145,288,280,290,i%5*226,Math.floor(i/5)*230,226,230);
    });
    return sheet.toDataURL().split(',')[1]}''',n)
  (out/f'brom-{n}.png').write_bytes(base64.b64decode(data))

 print("Brom, 8 tiers × 10 views, idle and service leg coverage PASS")
