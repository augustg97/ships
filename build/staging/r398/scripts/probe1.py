import sys,json,time
from playwright.sync_api import sync_playwright
port=sys.argv[1]; out=sys.argv[2]; J=open('scripts/contrast.js').read()
views=['#e=3&t=1588','#e=5&t=1870','#v=ship&s=dhow','#v=action&b=armada&day=9','#e=3&f=hanse','#e=6&t=1990']
M={}
with sync_playwright() as p:
    b=p.chromium.launch(headless=False,args=['--use-angle=metal'])
    pg=b.new_page(viewport={'width':1440,'height':900}); pg.set_default_timeout(150000)
    for v in views:
        try:
            pg.goto('about:blank'); pg.goto(f'http://localhost:{port}/index.html?frozen=1{v}')
            for i in range(120):
                time.sleep(1)
                if pg.evaluate('window.__FRAME_READY===true'): break
            for k,x in pg.evaluate(J).items():
                if k not in M or M[k][0]>x[0]: M[k]=x+[v]
            print(v,'ready',i,len(M),flush=True)
            if 'action' in v:
                print(pg.evaluate('''()=>{const B=SHIPS_BT.BT,o=[];const d=x=>B.ships.slice(0,40).map(s=>Math.round(((s.hd*180/Math.PI)%360+360)%360));o.push(B.ships.length,'fleetHd '+B.fleetHd,'t0 '+d());for(let k=0;k<200;k++)SHIPS_BT.btFrame(0,0.05);o.push('t10 '+d());const R=B.renderer;o.push('tris '+R.info.render.triangles+' calls '+R.info.render.calls);return o}'''),flush=True)
        except Exception as e: print(v,'ERR',str(e)[:300],flush=True)
    b.close()
json.dump(M,open(out,'w'),indent=0)
for k,x in sorted(M.items(),key=lambda t:t[1][0]):
    if x[0]<4.5: print(x[0],x[1],k[:70],'| g',x[2],'c',x[3],'|',x[4],x[5])
