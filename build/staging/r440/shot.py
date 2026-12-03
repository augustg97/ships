import sys,time
from playwright.sync_api import sync_playwright
W='/Users/augustgweon/Ships/build/staging/r440/wit/'
F={'c8hi':'=1#v=action&bt=armada&day=8&cb=15&cd=3200&ch=70',
   'c7hi':'=1#v=action&bt=armada&day=7&cb=15&cd=3200&ch=70',
   'c8lo':'=1#v=action&bt=armada&day=8&cb=15&cd=1500&ch=11',
   'c9hi':'=1#v=action&bt=armada&day=9&cb=290&cd=3200&ch=70'}
port=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(headless=False,args=['--use-angle=metal'])
    pg=b.new_page(viewport={'width':1440,'height':900},device_scale_factor=1); pg.set_default_timeout(150000)
    er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:300])); pg.on('console',lambda m:er.append(m.text[:600]) if m.type=='error' else None)
    for n in sys.argv[2:]:
        pg.goto('about:blank'); pg.goto(f'http://localhost:{port}/index.html?frozen{F[n]}')
        for i in range(240):
            time.sleep(0.5)
            if pg.evaluate('window.__FRAME_READY===true'): break
        else: print('NOT READY',n)
        time.sleep(1.5)
        pg.add_style_tag(content='* { visibility: hidden !important; } canvas { visibility: visible !important; }')
        for tag,old in (('before','true'),('after','false')):
            pg.evaluate(f'() => {{ const X = SHIPS_BT, B = X.BT; B.roomOld = B.moorOld = {old}; X.btGoDay(B.day); }}')
            time.sleep(2.5)
            pg.screenshot(path=f'{W}{n}-{tag}.png'); print(n,tag,flush=True)
    print(er[:6]); b.close()
