import sys,time
from playwright.sync_api import sync_playwright
G='''(R,sc,cam)=>{const gl=R.getContext(),px=new Uint8Array(4),x=[];for(let i=0;i<21;i++){const t=performance.now();R.shadowMap.needsUpdate=%s;R.render(sc,cam);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);x.push(performance.now()-t)}x.sort((a,b)=>a-b);return x[10].toFixed(1)+' ms tris '+R.info.render.triangles+' calls '+R.info.render.calls}'''
port=sys.argv[1]; hide='hide' in sys.argv
with sync_playwright() as p:
    b=p.chromium.launch(headless=False,args=['--use-angle=metal'])
    pg=b.new_page(viewport={'width':1440,'height':900},device_scale_factor=2); pg.set_default_timeout(150000)
    er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:300])); pg.on('console',lambda m:er.append(m.text[:300]) if m.type=='error' else None)
    for a in sys.argv[2:]:
        if a=='hide': continue
        n,frag=a.split('@',1); t=time.time()
        pg.goto('about:blank'); pg.goto(f'http://localhost:{port}/index.html?frozen=1{frag}')
        for i in range(140):
            time.sleep(0.5)
            if pg.evaluate('window.__FRAME_READY===true'): break
        time.sleep(1)
        print(n,round(time.time()-t,1),'s',pg.evaluate('()=>('+G%'false'+')(SHIPS_BT.BT.renderer,SHIPS_BT.BT.scene,SHIPS_BT.BT.cam)'),'| with shadow',pg.evaluate('()=>('+G%'true'+')(SHIPS_BT.BT.renderer,SHIPS_BT.BT.scene,SHIPS_BT.BT.cam)'),flush=True)
        if hide: pg.add_style_tag(content='* { visibility: hidden !important; } canvas { visibility: visible !important; }')
        pg.screenshot(path=f'wit/{n}-{port}.png')
    print(er[:6]); b.close()
