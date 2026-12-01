import sys,time
from playwright.sync_api import sync_playwright
G='''(pre)=>{const B=SHIPS_BT.BT,R=B.renderer,gl=R.getContext(),px=new Uint8Array(4),x=[];eval(pre);for(let i=0;i<31;i++){const t=performance.now();R.render(B.scene,B.cam);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);x.push(performance.now()-t)}x.sort((a,b)=>a-b);return x[15].toFixed(1)}'''
H=open('scripts/probe2.py').read().split("H='''")[1].split("'''")[0]
with sync_playwright() as p:
    b=p.chromium.launch(headless=False,args=['--use-angle=metal'])
    pg=b.new_page(viewport={'width':1440,'height':900},device_scale_factor=2); pg.set_default_timeout(60000)
    for v in ['#v=action&bt=armada&day=9&cb=15&cd=1500&ch=11','#v=action&bt=salamis&day=5&cb=60&cd=950&ch=16','#v=action&bt=myeongnyang&day=3&cb=45&cd=1100&ch=13','#v=action&bt=armada&day=11&cb=250&cd=300&ch=14','#v=action&bt=armada&day=3&cb=60&cd=420&ch=12']:
        pg.goto('about:blank'); pg.goto(f'http://localhost:8151/index.html?frozen=1{v}')
        for i in range(60):
            time.sleep(1)
            if pg.evaluate('window.__FRAME_READY===true'): break
        time.sleep(1); pg.screenshot(path='wit/ab-'+v.split('bt=')[1].split('&cb')[0].replace('&','-')+'.png')
        if 'day=3&cb=60' in v or 'day=11' in v: print(v,i,flush=True); print(pg.evaluate(H)); continue
        print(v,i,'all',pg.evaluate(G,''),'no shadow pass',pg.evaluate(G,'R.shadowMap.autoUpdate=false'),'no wakes',pg.evaluate(G,'B.sea.material.uniforms.uWakeN.value=0'),'back',pg.evaluate(G,''),flush=True)
        pg.evaluate('SHIPS_BT.BT.renderer.shadowMap.autoUpdate=true')
        print(pg.evaluate(H),flush=True)
    b.close()
