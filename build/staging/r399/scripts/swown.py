import sys,time,json
from playwright.sync_api import sync_playwright
d=json.load(open('tree/data/battles.json')); H=[b for b in d['battles'] if b['id']=='armada'][0]['hulls']
V=json.load(open('tree/data/vessels.json')); 
with sync_playwright() as p:
    b=p.chromium.launch(headless=False,args=['--use-angle=metal'])
    for k in sys.argv[1].split(','):
        W=json.loads(json.dumps(V)); c=[v for v in W['vessels'] if v['id']=='carrack'][0]; c['hull']={**c['hull'],**H[k]['hull']}; t=json.dumps(W)
        pg=b.new_page(viewport={'width':1440,'height':900},device_scale_factor=1.5); pg.set_default_timeout(150000)
        pg.route('**/data/vessels.json*',lambda r,q,t=t:r.fulfill(body=t,content_type='application/json'))
        for a in sys.argv[2:]:
            n,f=a.split('@'); pg.goto('about:blank'); pg.goto(f'http://localhost:8151/index.html?frozen=1#v=ship&s=carrack{f}')
            for i in range(140):
                time.sleep(0.5)
                if pg.evaluate('window.__FRAME_READY===true'): break
            time.sleep(1); pg.add_style_tag(content='* { visibility: hidden !important; } canvas { visibility: visible !important; }')
            pg.screenshot(path=f'wit/sw-{k}-{n}.png')
        pg.close()
    b.close()
