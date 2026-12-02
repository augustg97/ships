# r404 witness: shot.py <port> <tag> <ui:0|1> name=fragment ...  (headed Metal, one page, UI kept when ui=1)
import sys,time
from playwright.sync_api import sync_playwright
W='/Users/augustgweon/Ships/build/staging/r406/wit/'
port=sys.argv[1]; tag=sys.argv[2]; ui=sys.argv[3]=='1'
with sync_playwright() as p:
    b=p.chromium.launch(headless=False,args=['--use-angle=metal'])
    pg=b.new_page(viewport={'width':1440,'height':900},device_scale_factor=1); pg.set_default_timeout(150000)
    er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:300])); pg.on('console',lambda m:er.append(m.text[:600]) if m.type=='error' else None)
    for a in sys.argv[4:]:
        n,frag=a.split('=',1)
        pg.goto('about:blank'); pg.goto(f'http://localhost:{port}/index.html?frozen={__import__('os').environ.get('FROZEN','1')}#{frag}')
        for i in range(240):
            time.sleep(0.5)
            if pg.evaluate('window.__FRAME_READY===true'): break
        else: print('NOT READY',n)
        time.sleep(1.5)
        if not ui: pg.add_style_tag(content='* { visibility: hidden !important; } canvas { visibility: visible !important; }')
        else: print(n, pg.evaluate("(document.getElementById('btSun')||{}).textContent"), '|', pg.evaluate("(document.getElementById('btSun')||{}).title||''")[:80])
        pg.screenshot(path=f'{W}{n}-{tag}.jpg',type='jpeg',quality=92); print(n,flush=True)
    print(er[:6]); b.close()
