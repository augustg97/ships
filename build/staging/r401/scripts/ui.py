import time,sys
from playwright.sync_api import sync_playwright
U='http://localhost:8152/index.html?frozen=1#e=4&v=sea'
with sync_playwright() as p:
    b=p.chromium.launch(headless=False,args=['--use-angle=metal'])
    for mode in ['once','always']:
        pg=b.new_page(viewport={'width':1440,'height':900}); n=[0]; navs=[0]
        def h(r):
            n[0]+=1
            if mode=='always' or n[0]==1: r.abort()
            else: r.continue_()
        pg.route('**/js/hull.js*',h); pg.on('framenavigated',lambda f:navs.__setitem__(0,navs[0]+1))
        pg.goto(U); t=time.time(); ok=False
        while time.time()-t<40:
            time.sleep(.5)
            try:
                ok=pg.evaluate('window.__FRAME_READY===true')
                if ok and mode=='once': break
                if mode=='always' and time.time()-t>14: break
            except Exception: pass
        time.sleep(1)
        print(mode,'ready',ok,'asked',n[0],'loads',navs[0],'note',pg.inner_text('#loadnote') if pg.query_selector('#loadnote') else None,'splash',pg.evaluate("document.getElementById('splash')&&document.getElementById('splash').className"),'ss',pg.evaluate('sessionStorage.retry||null'))
        pg.screenshot(path=f'/Users/augustgweon/Ships/build/staging/r401/wit/ui-{mode}.png'); 
        if mode=='once': print(pg.evaluate("[...document.querySelectorAll('#tabs .tab b')].map(e=>e.getBoundingClientRect().top)"), pg.evaluate("[document.getElementById('voyages').getBoundingClientRect().bottom,document.getElementById('eras').getBoundingClientRect().top]"))
        pg.close()
    b.close()
