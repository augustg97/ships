import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(headless=False,args=['--use-angle=metal'])
    for port in (8151,8150,8151,8150):
        pg=b.new_page(viewport={'width':1440,'height':900},device_scale_factor=2); pg.set_default_timeout(150000)
        t=time.time(); pg.goto(f'http://localhost:{port}/index.html?frozen=1#v=ship&s=dhow')
        for i in range(100):
            time.sleep(1)
            if pg.evaluate('window.__FRAME_READY===true'): break
        print(port,'ready',round(time.time()-t),'s', pg.evaluate('''()=>{const R=SW.renderer,gl=R.getContext(),px=new Uint8Array(4),x=[];const e=gl.getExtension('WEBGL_debug_renderer_info');for(let i=0;i<41;i++){const t=performance.now();R.render(SW.scene,SW.cam);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);x.push(performance.now()-t)}x.sort((a,b)=>a-b);return [gl.getParameter(e.UNMASKED_RENDERER_WEBGL),'median '+x[20].toFixed(1)+' ms','tris '+R.info.render.triangles]}'''),flush=True); pg.close()
    b.close()
