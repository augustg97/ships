import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(headless=True); pg=b.new_page(viewport={'width':1000,'height':640}); pg.set_default_timeout(120000); pg.on('pageerror',lambda e:print('PE',e))
    pg.goto('http://localhost:8150/index.html?frozen=1#v=ship&s=dhow')
    for i in range(60):
        time.sleep(1.5)
        if pg.evaluate('window.__FRAME_READY===true'): break
    print(pg.evaluate('''()=>{const v=SW.spec;SHIPS_YARD.yardOpen(v);const Y=SHIPS_YARD.YARD;Y.spin=false;Y.lat=0.12;SHIPS_YARD.yardFrame(Y.t0+3000);return [Y.on,Y.ship.position.y,Y.ship.rotation.x,Y.ship.rotation.z]}'''))
    open('wit/yard.png','wb').write(__import__('base64').b64decode(pg.evaluate('''()=>{const Y=SHIPS_YARD.YARD;SHIPS_YARD.yardFrame(Y.t0+3000);return Y.renderer.domElement.toDataURL('image/png').split(',')[1]}'''))); b.close()
