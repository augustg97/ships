import sys,time
from playwright.sync_api import sync_playwright
G='''(R,sc,cam)=>{const gl=R.getContext(),px=new Uint8Array(4),x=[];for(let i=0;i<41;i++){const t=performance.now();R.render(sc,cam);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);x.push(performance.now()-t)}x.sort((a,b)=>a-b);return 'median '+x[20].toFixed(1)+' ms, min '+x[0].toFixed(1)}'''
with sync_playwright() as p:
    b=p.chromium.launch(headless=False,args=['--use-angle=metal'])
    for k in range(2):
      for port in (8149,8151):
        pg=b.new_page(viewport={'width':1440,'height':900},device_scale_factor=2); pg.set_default_timeout(150000)
        for n,fr in (('grav close','=1#v=action&bt=armada&day=9&cb=60&cd=600&ch=14'),('quarter','=1#e=7&f=boxroute&fb=60&fd=20&fz=900'),('treasure','=1#e=4&f=zhenghe')):
            pg.goto('about:blank'); pg.goto(f'http://localhost:{port}/index.html?frozen{fr}')
            for i in range(140):
                time.sleep(.5)
                if pg.evaluate('window.__FRAME_READY===true'): break
            time.sleep(1.5)
            print(n,port,pg.evaluate('()=>('+G+')(...(location.hash.includes("action")?[SHIPS_BT.BT.renderer,SHIPS_BT.BT.scene,SHIPS_BT.BT.cam]:[renderer,SHIPS_PSG.PSG.scene,SHIPS_PSG.PSG.cam]))'),flush=True)
        pg.close()
    b.close()
