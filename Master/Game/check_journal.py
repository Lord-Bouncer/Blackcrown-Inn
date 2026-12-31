"""Small screens, high-DPI portrait sources, journal and distinct story replies."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.environ.get('SHOTS','/tmp/journal09'))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
 errors=[]
 for w,h in [(320,568),(390,844),(412,915)]:
  p=b.new_page(viewport=dict(width=w,height=h),is_mobile=True,has_touch=True,device_scale_factor=3 if w==390 else 1)
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.goto(os.environ.get('GAME_URL','http://127.0.0.1:3000/'),timeout=90000)
  p.wait_for_function('ready')
  js=p.evaluate
  js("""task=5;served=12;sales[0]=12;cash=17;build={day:1,paid:24,left:0};
  setLevel(2);changeScene(true);legacy={path:'shadow',stage:'done',personal:null};
  shift.minute=1120;stopEntry();""")
  assert js('valid(gameData())')
  def inspect(name):
   p.wait_for_timeout(70)
   size=js("""[dlg.scrollWidth-dlg.clientWidth,dlg.scrollHeight-dlg.clientHeight]""")
   if w!=412:p.screenshot(path=out/f'{name}-{w}.png')
   if max(size)>1:errors.append((w,name,size))
  p.locator('#ledger').tap()
  inspect('home')
  for i,name in enumerate(['tables','money','stock','overview']):
   p.locator('.ribbon button').nth((i+1)%4).tap()
   inspect(name)
  for name,op in [('prices','tradePanel()'),('day','shiftPanel()'),('shop','shop()'),('menu','market()'),('help',"$('#guide').click()"),('hero',"$('#bio').click()"),('brom','bromTalk()'),('club','clubPanel()'),('elf',"legacy=blankLegacy();remember('intro');introduction();$('#ok').click()"),('decision',"remember('choice');decision()"),('warning',"confirmPath('shadow')")]:
   js('dlg.close();'+op)
   inspect(name)
   if name in ['hero','elf','brom']:
    assert js("$('#portrait').width>=$('#portrait').offsetWidth*devicePixelRatio")
  js("dlg.close();introduction();$('#ok').click()")
  p.get_by_role('button',name='За копию',exact=False).tap()
  for i in range(3):p.locator('#ok').tap()
  assert js("legacy.tone==='wit'&&legacy.stage==='choice'&&valid(gameData())")
  p.reload();p.wait_for_function('ready')
  js("privateTalk()")
  assert js("$('#speech').textContent.includes('пошлину')")
  print(w,errors,flush=True)
  p.close()
 b.close()
 assert not errors,errors
