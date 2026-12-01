import time,sys
from playwright.sync_api import sync_playwright
from PIL import Image
with sync_playwright() as p:
    b=p.chromium.launch(headless=True); pg=b.new_page(viewport={'width':1000,'height':600}); pg.set_default_timeout(120000)
    pg.goto('http://localhost:8150/index.html?frozen=1#v=action&bt=armada&day=9&cb=60&cd=260&ch=14')
    for i in range(60):
        time.sleep(1.5)
        if pg.evaluate('window.__FRAME_READY===true'): break
    pg.add_style_tag(content='* { visibility: hidden !important; } canvas { visibility: visible !important; }')
    shot=lambda n,js: (pg.evaluate(js), open(f'wit/fl-{n}.jpg','wb').write(__import__('base64').b64decode(pg.evaluate('''()=>{const B=SHIPS_BT.BT;B.renderer.render(B.scene,B.cam);return document.getElementById(B.renderer.domElement.id).toDataURL('image/jpeg',0.9).split(',')[1]}'''))))
    shot('flat','()=>{const B=SHIPS_BT.BT;B.on=false;const s=B.ships[5].obj.position;B.cam.near=0.5;B.cam.updateProjectionMatrix();B.sea.material.uniforms.uCam.value.set(s.x+50,12,s.z-50);B.cam.position.set(s.x+50,12,s.z-50);B.cam.lookAt(s.x,3,s.z);B.cam.updateMatrixWorld();B.sea.material.uniforms.uWave.value.forEach(w=>w.w=0);B.ships.forEach(s=>{s.obj.position.y=0;s.obj.rotation.x=s.obj.rotation.z=0});}')
    shot('heel','()=>{SHIPS_BT.BT.ships.forEach(s=>{s.obj.rotation.z=0.11});}')
    b.close()
