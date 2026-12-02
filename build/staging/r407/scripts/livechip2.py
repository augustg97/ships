import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(headless=False,args=['--use-angle=metal'])
    pg=b.new_page(viewport={'width':1440,'height':900}); pg.set_default_timeout(200000)
    er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:200]))
    pg.goto(f'https://augustg97.github.io/ships/index.html?nc={time.time()}#v=action&bt=armada&day=9')
    for i in range(120):
        time.sleep(0.5)
        if pg.evaluate('window.__FRAME_READY===true'): break
    time.sleep(3)
    print(pg.evaluate("""async ()=>{const e=document.getElementById('btSun'); const r=APP.loadProvenance? await APP.loadProvenance():null;
      const B=SHIPS_BT.BT; const d=B.spec&&B.spec.campaign[9];
      return {chip:e&&e.textContent, tl:e&&e.title.length, prov:r&&{split:r.split,merged:r.merged,missed:r.missed.length}, spec:B.spec&&B.spec.id, cur:B.curDay&&B.curDay.d, contested:d&&d.sun.contested&&d.sun.contested.slice(0,60), sp:B.spec&&(B.spec.sunProvenance||'').length}}"""))
    print(er[:4]); b.close()
