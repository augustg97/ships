import sys,time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(headless=True); pg=b.new_page(viewport={'width':900,'height':600})
    pg.on('pageerror',lambda e:print('PE',e)); pg.on('requestfailed',lambda r:print('RF',r.url,r.failure))
    pg.goto('http://localhost:8149/index.html?frozen=1#v=ship&s='+sys.argv[1])
    for i in range(35):
        time.sleep(2)
        if pg.evaluate('window.__FRAME_READY===true'): break
    time.sleep(2); print(i*2,'s SW.on', pg.evaluate("typeof SW!=='undefined'&&SW.on")); b.close()
