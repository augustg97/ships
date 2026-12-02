import sys,time,json
from playwright.sync_api import sync_playwright
port=sys.argv[1]; frag=sys.argv[2]
with sync_playwright() as p:
    b=p.chromium.launch(headless=False,args=['--use-angle=metal'])
    pg=b.new_page(viewport={'width':1440,'height':900}); pg.set_default_timeout(150000)
    pg.goto(f'http://localhost:{port}/index.html?frozen=1#{frag}')
    for i in range(240):
        time.sleep(0.5)
        if pg.evaluate('window.__FRAME_READY===true'): break
    r=pg.evaluate('''()=>{const B=SHIPS_BT.BT, c=B.camera||B.cam; const o={cam:c?[c.position.x,c.position.y,c.position.z]:null, land:B.land?[B.land.position.x,B.land.position.z]:null, day:[B.dayLonR*57.2958,B.dayLatR*57.2958], wide:!!B.wideGrid, wb:B.wideB};
      const P=[]; if(c){ for(let k=0;k<=20;k++){const t=k/20,x=c.position.x*(1-t),z=c.position.z*(1-t); P.push([Math.round(x),Math.round(z),Math.round(SHIPS_BT.btElevLocal(x,z)*10)/10]);} } o.line=P; return o;}''')
    print(json.dumps(r)); b.close()
