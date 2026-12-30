"""Mobile touch checks against the standalone preview served on port 3000."""
import os
from playwright.sync_api import sync_playwright

url = os.environ.get('GAME_URL','http://127.0.0.1:3000/')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for width, height in [(320,568),(390,844),(412,915)]:
        page = browser.new_page(viewport=dict(width=width,height=height),has_touch=True,is_mobile=True)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.set_default_timeout(9000)
        page.goto(url+'?scene=hall',timeout=60000)
        page.wait_for_function('ready')
        def tap(a,b):
            rect = page.locator('#map').bounding_box()
            page.touchscreen.tap(rect['x'] + rect['width']*a/512, rect['y'] + rect['height']*b/768)
        assert page.evaluate('!inside && task===0 && level===0')
        page.evaluate('''() => {
            task=5;cash=5;setLevel(1);changeScene(true);
        }''')
        assert page.evaluate('inside && document.body.scrollWidth <= innerWidth && document.body.scrollHeight <= innerHeight')
        if width == 390:
            page.wait_for_timeout(200)
            page.screenshot(path='/tmp/hall-test.png')
            assert page.evaluate('''()=>{
                for (const a of hallSpots) for (const b of hallSpots) {
                    const [X,Y]=b.slice(3,5);
                    x=a[3];y=a[4];
                    const r=route(X,Y);
                    if(r.some(([u,v])=>!walk(u,v)))return false;
                    if(a!==b && (!r.length || r.at(-1)[0]!==X || r.at(-1)[1]!==Y))return false;
                }
                x=364;y=680;return true
            }''')
            tap(150,234)
            page.wait_for_selector('dialog[open]')
            assert page.inner_text('h2')=='Бром'
            page.locator('#ok').tap()
        tap(119,500)
        page.wait_for_function('sitting')
        page.wait_for_timeout(300)
        if width == 390:
            page.screenshot(path='/tmp/seat-test.png')
            page.locator('#seat').tap()
            assert page.evaluate('!sitting')
            page.locator('#seat').tap()
            page.wait_for_function('sitting')
        tap(340,424)
        page.wait_for_function('!sitting && !dest && Math.hypot(x-340,y-424)<5')
        tap(362,741)
        page.wait_for_function('!inside')
        assert page.evaluate('y===492 && x===282')
        if width == 390:
            tap(282,415)
            page.wait_for_function('inside')
            page.locator('#leave').tap()
            page.wait_for_function('!inside')
        else:
            assert page.evaluate('task===5 && level===1')
        assert not errors, errors
        print(width, 'OK')
        page.close()
    browser.close()
