from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 p.on('pageerror',lambda err: print(err))
 p.goto("http://127.0.0.1:3000")
 p.wait_for_function('ready')
 p.wait_for_timeout(150)
 p.screenshot(path='view-test.png')
 print(p.evaluate('''()=>{let tests=0;for(let i=0;i<8;i++){setLevel(i);for(let a of spots)for(let b of spots){x=a[3];y=a[4];let r=route(b[3],b[4]);if(a!==b&&(!r.length||Math.hypot(r.at(-1)[0]-b[3],r.at(-1)[1]-b[4])>4))return [a,b];tests++}} x=256;y=688;setLevel(0);return tests}'''))
 for i in range(5):
  x,y=p.evaluate('spots[%s].slice(1,3)'%i)
  z=p.locator('#map').bounding_box()
  p.touchscreen.tap(z['x']+z['width']*x/512,z['y']+z['height']*y/768)
  p.wait_for_selector('dialog[open]',timeout=5000)
  print(p.inner_text('h2'))
  p.locator('#ok').tap()
 assert p.evaluate('task===5&&level===1')
 b.close()
