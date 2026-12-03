import sys, time, math
from playwright.sync_api import sync_playwright
W = '/Users/augustgweon/Ships/build/staging/r442/wit/'
with sync_playwright() as p:
    b = p.chromium.launch(headless=False, args=['--use-angle=metal'])
    pg = b.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=1); pg.set_default_timeout(150000)
    er = []; pg.on('pageerror', lambda e: er.append(str(e)[:300]))
    pg.goto('http://localhost:8149/index.html?frozen=1#v=action&bt=myeongnyang&day=3')
    for i in range(400):
        time.sleep(0.5)
        if pg.evaluate('window.__FRAME_READY===true'): break
    time.sleep(1.5)
    ll = pg.evaluate('''() => { const B = SHIPS_BT.BT, s = B.ships[20], R = 6371000, la = B.dayLatR + s.tz / R;
        return [(B.dayLonR - s.tx / (R * Math.cos(la))) * 180 / Math.PI, la * 180 / Math.PI, s.lh ?? s.hd]; }''')
    print('ship 20 at', ll, flush=True)
    pg.add_style_tag(content='* { visibility: hidden !important; } canvas { visibility: visible !important; }')
    for cam in sys.argv[1:]:
        cb, cd, ch = cam.split(',')
        pg.evaluate(f"() => {{ location.hash = 'v=action&bt=myeongnyang&day=3&ct={ll[0]:.5f},{ll[1]:.5f}&cb={cb}&cd={cd}&ch={ch}'; }}")
        time.sleep(4)
        for tag, old in (('before', 'true'), ('after', 'false')):
            pg.evaluate(f'() => {{ const X = SHIPS_BT, B = X.BT; B.lineOld = {old}; X.btGoDay(B.day); }}')
            time.sleep(2.5)
            pg.screenshot(path=f'{W}s20-{cb}-{ch}-{tag}.png'); print(cam, tag, flush=True)
    print(er[:6]); b.close()
