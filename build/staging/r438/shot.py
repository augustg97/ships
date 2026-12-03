import sys,time
from playwright.sync_api import sync_playwright
W='/Users/augustgweon/Ships/build/staging/r438/wit/'
F={'g37':'=1#v=action&bt=armada&day=10&ct=2.1110,51.0185&cb=200&cd=260&ch=40',
   'g37lo':'=1#v=action&bt=armada&day=10&ct=2.1110,51.0185&cb=180&cd=300&ch=12',
   'g21':'=1#v=action&bt=armada&day=10&ct=2.1190,51.0193&cb=200&cd=220&ch=40',
   'my2':'=1#v=action&bt=myeongnyang&day=2&cb=200&cd=420&ch=55','le7lo':'=1#v=action&bt=lepanto&day=7&ct=21.1422,38.3045&cb=170&cd=260&ch=9',
   'alep':'=1#v=action&bt=lepanto&day=7&cb=170&cd=1200&ch=9',
   'sa2':'=1#v=action&bt=salamis&day=2&cb=200&cd=900&ch=60',
   'my1':'=1#v=action&bt=myeongnyang&day=1&ct=126.3597,34.5259&cb=200&cd=420&ch=55',
   'ar10':'=1#v=action&bt=armada&day=10&ct=2.1130,51.0184&cb=200&cd=420&ch=55',
   'le7':'=1#v=action&bt=lepanto&day=7&ct=21.1422,38.3045&cb=200&cd=420&ch=55'}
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
            pg.evaluate(f'() => {{ const X = SHIPS_BT, B = X.BT; B.soleOld = {old}; X.btGoDay(B.day); }}')
            time.sleep(2.5)
            pg.screenshot(path=f'{W}{n}-{tag}.png'); print(n,tag,flush=True)
    print(er[:6]); b.close()
