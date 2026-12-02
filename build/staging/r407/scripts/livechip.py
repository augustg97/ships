import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(headless=False,args=['--use-angle=metal'])
    pg=b.new_page(viewport={'width':1440,'height':900}); pg.set_default_timeout(200000)
    for day in (9,2):
        bt='armada' if day==9 else 'lepanto'
        pg.goto('about:blank'); pg.goto(f'https://augustg97.github.io/ships/index.html?nc={time.time()}#v=action&bt={bt}&day={day}')
        for i in range(300):
            time.sleep(0.5)
            r=pg.evaluate("()=>{const e=document.getElementById('btSun'); return e && e.title && e.title.length>50 ? [e.textContent, e.title.slice(0,300)] : null}")
            if r: break
        print(bt, day, r)
    b.close()
