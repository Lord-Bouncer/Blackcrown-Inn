"""Timer boundaries, repeated confirmation, full export and legacy games."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.set_default_timeout(30000)
 p.goto(os.environ.get('GAME_URL','http://127.0.0.1:3000/'),timeout=60000)
 p.wait_for_function('ready')
 js=p.evaluate
 assert js("""()=>{
 task=5;served=100;sales[0]=100;cash=305;setLevel(1);changeScene(true);
 const d={...gameData(),version:6};delete d.build;delete d.upper;delete d.pantry;
 if(!valid(d)||upgrade(d).build!==null)return false;
 shift.minute=1200;estimate();const confirm=$('#ok').onclick;confirm();confirm();dlg.close();
 tickClock(30);stopEntry();
 if(cash!==281||build.left!==300||shift.mode!=='closed')return false;
 nextDay();tickClock(30);saveGame();return build.left===240&&valid(gameData())
 }""")
 p.reload();p.wait_for_function('ready')
 assert js("""()=>{
 if(!build||build.left>240||build.left<230||cash!==281)return false;
 shift.minute=1320-build.left;
 tickClock(360);
 if(level!==2||shift.mode!=='closed'||build.left!==0||!valid(gameData()))return false;
 nextDay();enterFloor(1);enterFloor(2);
 for(let i=0;i<18;i++)furniture.push({id:2,r:0,u:null,v:null});
 for(const id of [3,6,7])furniture.push({id,r:0,u:null,v:null});
 stock=Array(24).fill(0);cash-=furnishingCost(furniture)+72;
 for(let n=0;n<6;n++){stopEntry();nextDay()}
 const data=gameData();
 return shift.history.length===7&&valid(data)&&JSON.stringify(data).length<8192
 }""")
 p.locator('#guide').tap()
 with p.expect_download() as dl:p.locator('#backup').tap()
 file=dl.value.path()
 assert file.stat().st_size<=8192
 p.evaluate('localStorage.clear();ready=false')
 p.reload();p.wait_for_function('ready')
 p.locator('#guide').tap();p.locator('#file').set_input_files(file)
 p.wait_for_function("document.querySelector('h2').textContent==='Загрузить игру?'")
 with p.expect_navigation():p.locator('#ok').tap()
 p.wait_for_function('ready')
 assert js('level===2&&upper===2&&furniture.length===21&&stock.length===24&&valid(gameData())')
 assert not errors,errors
 print('Early close, exact deadline, v6, full v7 export/import PASS')
 b.close()
