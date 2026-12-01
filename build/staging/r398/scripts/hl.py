import time
from playwright.sync_api import sync_playwright
G='''(pre)=>{const B=SHIPS_BT.BT,R=B.renderer,gl=R.getContext(),px=new Uint8Array(4),x=[];eval(pre);for(let i=0;i<3;i++){const t=performance.now();R.render(B.scene,B.cam);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);x.push(Math.round(performance.now()-t))}return x.join()}'''
with sync_playwright() as p:
    b=p.chromium.launch()
    for port in (8151,8152):
        pg=b.new_page(viewport={'width':1440,'height':900},device_scale_factor=2); pg.set_default_timeout(240000); t=time.time()
        pg.goto(f'http://localhost:{port}/index.html?frozen=1#v=action')
        for i in range(70):
            time.sleep(1)
            if pg.evaluate('window.__FRAME_READY===true'): break
        print(port,'ready',round(time.time()-t),flush=True)
        print('all',pg.evaluate(G,''),flush=True)
        if port==8151:
            print('shadow redraw',pg.evaluate(G,'R.shadowMap.needsUpdate=true'),flush=True)
            print('no wakes',pg.evaluate(G,'B.sea.material.uniforms.uWakeN.value=0'),flush=True)
            print('no receive',pg.evaluate(G,'B.sea.receiveShadow=false;B.seaBack.receiveShadow=false;B.sea.material.uniforms.uWakeN.value=0'),flush=True)
        pg.close()
    b.close()
