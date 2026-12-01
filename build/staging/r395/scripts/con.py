import sys,time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(headless=True); pg=b.new_page(viewport={'width':1440,'height':900})
    pg.on('console',lambda m: m.type in('error','warning') and print(m.type,m.text[:900])); pg.on('pageerror',lambda e:print('PE',e))
    pg.goto('http://localhost:8149/index.html?frozen'+sys.argv[1])
    for i in range(75):
        time.sleep(2)
        if pg.evaluate('window.__FRAME_READY===true'): break
    time.sleep(2); print(i*2,'s', pg.evaluate("[typeof SW!=='undefined'&&SW.renderer?SW.renderer.info.programs.length:0, typeof renderer!=='undefined'&&renderer?renderer.info.programs.length:0]"))
    pg.screenshot(path='wit/con.png'); b.close()
