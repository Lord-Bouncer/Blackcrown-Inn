"""Both clubs and sandbox separation, from mobile menus only until the first meeting."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.environ.get('SHOTS','/tmp/club08'));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for width,height,law in [(390,844,True),(320,568,False),(412,915,False)]:
  p=b.new_page(viewport=dict(width=width,height=height),is_mobile=True,has_touch=True)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.set_default_timeout(60000)
  p.goto(os.environ.get('GAME_URL','http://127.0.0.1:3000/'))
  js=p.evaluate
  def ready():
   p.wait_for_function('ready')
   assert js('!protectSave&&valid(gameData())'),errors
  def btn(id):p.locator('#'+id).tap()
  def choose(s):p.get_by_role('button',name=s).first.tap()
  def load(s):
   with p.expect_navigation():choose(s)
   ready()
  def shot(s):
   p.wait_for_timeout(160)
   assert js('document.body.scrollWidth<=innerWidth&&(!dlg.open||dlg.scrollWidth<=dlg.clientWidth)')
   p.screenshot(path=out/f'{s}-{width}.png')
  ready()
  original=js('localStorage.getItem(saveKey)')
  btn('guide');choose('Читы');load('Включить читы')
  assert js('testing&&task===0')
  btn('guide');shot('cheats');choose('+100')
  p.reload();ready()
  assert js('cash===100&&grant===100')
  btn('guide');load('Законный путь' if law else 'Теневой путь')
  assert js('testing&&cash===17&&legacy.stage==="done"')
  btn('ledger');choose('Книга клуба');shot('roster')
  name='Марта' if law else 'Шорох'
  choose(name);shot('card');choose('Принять');choose(name);choose('Взнос');shot('preview')
  choose('Отмена');assert js('cash===17')
  choose('Взнос');choose('Провести встречу');shot('result')
  before=js('cash')
  assert before==(21 if law else 25)
  btn('ok');btn('clock');shot('accounts');btn('back')
  p.reload();ready()
  assert js('club.meetings===1&&club.last===shift.day&&shift.history[0][6]===club.coins')
  assert js("""()=>{
   const click=()=>dlg.querySelector('button.extra').click();
   clubPreview(0,false);click();dlg.close();
   if(club.meetings!==1)return false;
   for(const favor of [false,true,false]){
    nextDay();tickClock(300);stopEntry();
    if(club.today!==0)return false;
    if(club.heat===2){
     const n=cash;clubPreview(0,false);click();dlg.close();if(n!==cash)return false;
    }
    clubPreview(0,favor);click();dlg.close();
    if(!valid(gameData()))return false;
   }
   return club.meetings===4&&club.trust[0]===3&&club.favors===1&&clubLimit(club)===3;
  }""")
  assert js('cash')==(31 if law else 41)
  js('clubPanel()');shot('expanded')
  choose('Лисса' if law else 'Филин');choose('Принять')
  choose(name);choose('Исключить из клуба');choose('Исключить')
  assert js('club.members.length===1&&club.members[0]===2&&valid(gameData())')
  btn('ok');btn('guide');load('Вернуться в основную игру')
  assert js('!testing&&task===0&&cash===0&&sessionStorage.getItem(sandboxKey)===null')
  assert js('localStorage.getItem(saveKey)')==original
  assert not errors,errors
  print(width,'club and cheats PASS',flush=True)
  p.close()
 b.close()
