# sun.py <port> <tag> <frag with %T> t,t,t : a ladder of hours in the close-up; prints the sun's height and the key
import sys,time
from playwright.sync_api import sync_playwright
W='/Users/augustgweon/Ships/build/staging/r403/wit/'
port,tag,frag=sys.argv[1:4]
with sync_playwright() as p:
    b=p.chromium.launch(headless=False,args=['--use-angle=metal'])
    pg=b.new_page(viewport={'width':1440,'height':900},device_scale_factor=1); pg.set_default_timeout(150000)
    er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:300])); pg.on('console',lambda m:er.append(m.text[:600]) if m.type=='error' else None)
    for t in sys.argv[4].split(','):
        for fb in (sys.argv[5].split(',') if len(sys.argv)>5 else ['']):
            pg.goto('about:blank'); pg.goto(f'http://localhost:{port}/index.html?frozen={t}#{frag}'+(f'&fb={fb}' if fb else ''))
            for i in range(240):
                time.sleep(0.5)
                if pg.evaluate('window.__FRAME_READY===true'): break
            else: print('NOT READY',t)
            time.sleep(1.2)
            print(t,fb,pg.evaluate("(()=>{const P=SHIPS_PSG.PSG,L=P.sea.material.uniforms.uSun.value;return [L.y.toFixed(3),(Math.atan2(L.x,L.z)*57.3).toFixed(0),P.sun.intensity.toFixed(2),P.tint?P.tint.toArray().map(x=>x.toFixed(2)).join('/'):'']})()"),flush=True)
            pg.add_style_tag(content='* { visibility: hidden !important; } canvas { visibility: visible !important; }')
            pg.screenshot(path=f'{W}{tag}-{t}-{fb}.jpg',type='jpeg',quality=90)
    print(er[:6]); b.close()
