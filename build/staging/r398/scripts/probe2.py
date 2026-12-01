import sys,time
from playwright.sync_api import sync_playwright
G='''(R,sc,cam)=>{const gl=R.getContext(),px=new Uint8Array(4),x=[];for(let i=0;i<41;i++){const t=performance.now();R.render(sc,cam);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);x.push(performance.now()-t)}x.sort((a,b)=>a-b);return 'median '+x[20].toFixed(1)+' ms, min '+x[0].toFixed(1)+', tris '+R.info.render.triangles}'''
H='''()=>{const B=SHIPS_BT.BT,q=s=>Math.round(((s.hd*180/Math.PI)%360+360)%360),O=[];for(const [w,k] of [[0,0],[5,100],[30,500],[60,600]]){for(let i=0;i<k;i++)SHIPS_BT.btFrame(0,.05);const h=B.ships.map(q),d=B.ships.map(s=>Math.hypot(s.tx-s.x,s.tz-s.z));O.push('t'+w+' hd '+Math.min(...h)+'-'+Math.max(...h)+' off '+Math.max(...d).toFixed(0)+' m kn '+Math.min(...B.ships.map(s=>(s.thru===undefined?NaN:s.thru)/.5144)).toFixed(1)+'-'+Math.max(...B.ships.map(s=>(s.thru===undefined?NaN:s.thru)/.5144)).toFixed(1))}return 'fleetHd '+B.fleetHd.toFixed(0)+' way '+B.way+' '+O.join(' | ')}'''
with sync_playwright() as p:
    b=p.chromium.launch(headless=False,args=['--use-angle=metal'])
    for port in map(int,sys.argv[1:]):
        pg=b.new_page(viewport={'width':1440,'height':900},device_scale_factor=2); pg.set_default_timeout(150000)
        er=[]; pg.on('pageerror',lambda e:er.append(str(e))); pg.on('console',lambda m:er.append(m.text) if m.type=='error' else None)
        for v in ['#v=ship&s=dhow']+[f'#v=action&b={x}&day={d}' for x,d in (('armada',9),('armada',3),('salamis',5),('myeongnyang',6),('myeongnyang',3))]:
            pg.goto('about:blank'); pg.goto(f'http://localhost:{port}/index.html?frozen=1{v}')
            for i in range(140):
                time.sleep(1)
                if pg.evaluate('window.__FRAME_READY===true'): break
            time.sleep(1)
            if 'ship' in v[:8]: print(port,v,pg.evaluate('()=>('+G+')(SW.renderer,SW.scene,SW.cam)'),flush=True)
            else:
                if 'day=9' in v or 'salamis' in v: print(port,v,pg.evaluate('()=>('+G+')(SHIPS_BT.BT.renderer,SHIPS_BT.BT.scene,SHIPS_BT.BT.cam)'),flush=True)
                if 'armada' in v and 'day=9' in v: pg.screenshot(path=f'wit/p2-{port}-grav.png')
                print(port,v,pg.evaluate(H),flush=True)
        print(er[:6]); pg.close()
    b.close()
