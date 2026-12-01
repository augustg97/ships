import sys,time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(headless=False,args=['--use-angle=metal']); pg=b.new_page(viewport={'width':1440,'height':900}); pg.set_default_timeout(150000)
    er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:300])); req=[]; pg.on('request',lambda r:req.append(r.url))
    pg.goto('http://localhost:8153/index.html?frozen=1#e=4&v=sea&c=-5.55,35.99&z=260')
    pg.wait_for_function('window.__FRAME_READY===true',timeout=150000)
    print('about before', any('about.json' in u for u in req), 'climate', any('climate.png' in u for u in req))
    pg.screenshot(path='/Users/augustgweon/Ships/build/staging/r402/wit/docs-dc.jpg',type='jpeg',quality=85)
    pg.evaluate('openAbout()'); time.sleep(2); print('about after', any('about.json' in u for u in req), pg.evaluate("document.getElementById('aboutBody').innerText.slice(0,120)"))
    print(er); b.close()
