"""Non-test save v9, membership limits, archive, time skips and isolation."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.environ.get('SHOTS','/tmp/archive08'));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=320,height=568),is_mobile=True,has_touch=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.set_default_timeout(60000)
 p.goto(os.environ.get('GAME_URL','http://127.0.0.1:3000/'))
 js=p.evaluate
 def ready():
  p.wait_for_function('ready')
  assert js('!protectSave&&valid(gameData())')
 def btn(s):p.locator('#'+s).tap()
 def choose(s):p.get_by_role('button',name=s).first.tap()
 def shot(name):
  p.wait_for_timeout(160)
  assert js('!dlg.open||dlg.scrollWidth<=dlg.clientWidth')
  p.screenshot(path=out/(name+'.png'))
 ready()
 assert js("""()=>{
 task=5;served=12;sales[0]=12;cash=17;build={day:1,paid:24,left:0};
 setLevel(2);changeScene(true);legacy={path:'law',stage:'done',personal:'tea'};
 shift.minute=1120;stopEntry();
 const d=gameData();d.version=9;delete d.club;
 localStorage.setItem(saveKey,JSON.stringify(d));ready=false;
 return valid(d)&&upgrade(d).club.meetings===0;
 }""")
 p.reload();ready()
 assert js("""()=>{
 const act=()=>dlg.querySelector('button.extra').click();
 for(let i=0;i<2;i++){clubCard(i);act();dlg.close()}
 for(let day=1;day<=3;day++){
  clubPreview(0,true);act();dlg.close();
  if(!valid(gameData())||club.favors!==day)return false;
  if(day===2){clubCard(2);if(!dlg.querySelector('button.extra').disabled)return false;dlg.close()}
  if(day!==3){nextDay();tickClock(300);stopEntry()}
 }
 return clubLimit(club)===3&&cash===17&&!valid({...gameData(),grant:100,cash:117})
 }""")
 p.reload();ready()
 btn('ledger');choose('Книга клуба');choose('Архив Весперы');shot('archive')
 assert js("$('#speech').textContent.includes('чаем')")
 choose('Прочитать приписку');shot('note');btn('ok');btn('ok')
 main=js('localStorage.getItem(saveKey)')
 btn('guide');choose('Читы')
 with p.expect_navigation():choose('Включить читы')
 ready()
 btn('guide');shot('tools');choose('Следующий вечер')
 assert js("shift.day===4&&evening()&&testing&&club.favors===3")
 js('nextDay()');btn('guide');choose('Перейти к 18:00');btn('guide');choose('Закрыть смену')
 assert js("shift.day===5&&evening()&&valid(gameData())")
 btn('guide')
 with p.expect_navigation():choose('Встреча с Весперой')
 ready();p.wait_for_function("legacy.stage==='intro'&&dlg.open")
 js('dlg.close()');btn('guide')
 with p.expect_navigation():choose('Вернуться в основную игру')
 ready()
 assert js("!testing&&club.favors===3&&shift.day===3&&legacy.personal==='tea'&&localStorage.getItem(saveKey)") == main
 assert not errors,errors
 print('Archive, v9, nonempty original save, test-only chapter and time controls PASS')
 b.close()
