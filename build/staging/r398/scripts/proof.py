import sys,time
from playwright.sync_api import sync_playwright
A=open('tree/audit-hulls.js').read(); i=A.index("  /* ── A-INK (round 398)"); j=A.index("  /* ── A-FETCH (round 397):")
J="async()=>{const P=[];const say=(a,b,c)=>P.push([a,b,c].join(' | '));"+A[i:j]+";return P}"
with sync_playwright() as p:
    b=p.chromium.launch(headless=False,args=['--use-angle=metal'])
    M={'one water':("const clear = () => ","const clear = () => true || "),'head to north':("Math.atan2(-vx, vz) : hd0 + s.face","0 : 0"),'stopped':("Math.min(wantKn, polarSpeed","Math.min(0, polarSpeed"),'wake ahead':("set(s.x, s.z, -Math.sin(s.hd), Math.cos(s.hd))","set(s.x, s.z, Math.sin(s.hd), -Math.cos(s.hd))"),'no drift':("BT.over.x += BT.wayX * dt","BT.over.x += 0"),'no casters':("castShadows(proto)","fitSun")}
    for port in sys.argv[1:]:
        pg=b.new_page(viewport={'width':1440,'height':900})
        if port in M:
            t=open('tree/js/battle.js').read(); assert t.count(M[port][0])==1,port; t=t.replace(*M[port]); print('FAULT',port); pg.route('**/js/battle.js*',lambda r,q,t=t:r.fulfill(body=t,content_type='text/javascript')); port='8151'
        pg.set_default_timeout(150000); pg.goto(f'http://localhost:{port}/index.html?frozen=1#v=ship&s=dhow')
        for k in range(90):
            time.sleep(1)
            if pg.evaluate('window.__FRAME_READY===true'): break
        P=pg.evaluate(J); print(port,len(P)); from collections import Counter; print(Counter(x.split(' | ')[0]+' | '+x.split(' | ')[1] for x in P)); print('\n'.join(P[:4]),flush=True); pg.close()
    b.close()
