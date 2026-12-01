import time,json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(headless=True); pg=b.new_page(viewport={'width':300,'height':200}); pg.set_default_timeout(120000)
    pg.goto('http://localhost:8150/index.html?frozen=1#v=action&bt=armada&day=9&cb=60&cd=260&ch=14')
    for i in range(60):
        time.sleep(1.5)
        if pg.evaluate('window.__FRAME_READY===true'): break
    print(json.dumps(pg.evaluate('''()=>{const B=SHIPS_BT.BT;const u=B.sea.material.uniforms;return {t:B.t,ut:u.uTime.value,cam:B.cam.position,seaY:B.sea.position.y,mesh:u.uMesh.value,w:u.uWave.value.map(v=>[v.x,v.y,v.z,v.w].map(q=>+q.toFixed(2))),waves:B.waves.map(v=>v.map(q=>+q.toFixed(2))),
     ships:B.ships.slice(0,12).map(s=>{const off=Math.hypot(s.x-B.cam.position.x,s.z-B.cam.position.z),T=SHIPS_SEA.seaDrawn(B.waves,off,B.mesh),q=SHIPS_SEA.restAt(s.x,s.z,B.t,T);return [s.x,s.z,s.obj.position.y,SHIPS_SEA.seaAt(q.x,q.z,B.t,T).y,s.obj.rotation.x,s.obj.rotation.z,s.loa,off].map(v=>+v.toFixed(2))})}}'''))); b.close()
