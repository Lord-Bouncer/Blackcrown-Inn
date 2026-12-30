"""Small screen, save file round trip and invalid import. No real user data."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=320,height=568),is_mobile=True,has_touch=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.set_default_timeout(12000)
 p.goto(os.environ.get('GAME_URL','http://127.0.0.1:3000/'),timeout=60000)
 p.wait_for_function('ready')
 p.evaluate("task=5;setLevel(1);cash=8;served=1;sales[0]=1;changeScene(true)")
 p.locator('#guide').tap()
 p.screenshot(path='/tmp/settings.png')
 with p.expect_download() as dl:
  p.locator('#backup').tap()
 file=dl.value.path()
 p.locator('#file').set_input_files(dict(name='bad.json',mimeType='application/json',buffer=b'{}'))
 p.wait_for_function("document.querySelector('h2').textContent==='Файл не подходит'")
 assert p.evaluate('cash===8')
 p.locator('#ok').tap()
 p.evaluate('localStorage.clear();ready=false')
 p.reload()
 p.wait_for_function('ready')
 assert p.evaluate('cash===0 && task===0')
 p.locator('#guide').tap()
 p.locator('#file').set_input_files(file)
 p.wait_for_function("document.querySelector('h2').textContent==='Загрузить игру?'")
 with p.expect_navigation():p.locator('#ok').tap()
 p.wait_for_function('ready')
 assert p.evaluate("served===1 && cash===8 && task===5 && inside")
 assert not errors,errors
 print('Backup, invalid file, restore OK')
 b.close()
