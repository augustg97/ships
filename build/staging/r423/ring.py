import json
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    pg = br.new_page(viewport={"width": 1000, "height": 700})
    pg.goto("http://localhost:8149/?frozen=1#v=action&bt=myeongnyang&day=3", wait_until="load", timeout=150000)
    pg.wait_for_function("window.__FRAME_READY === true", timeout=300000)
    print(pg.evaluate("""() => { const B = SHIPS_BT.BT, br = b => (b * 180 / Math.PI + 360) % 360; return B.ships.slice(0, 13).map((s, i) => {
      const v = SHIPS_BT.btStreamVel(s.x, s.z), land = [];
      for (let r of [40, 80, 150]) { let l = ''; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; l += SHIPS_BT.btElevLocal(s.x - Math.sin(a) * r, s.z + Math.cos(a) * r) > 0 ? '#' : '.'; } land.push(l); }
      return [i, Math.round(br(Math.atan2(-v[0], v[1]))), +(Math.hypot(...v) / .5144).toFixed(2), Math.round(br(s.hd)), land.join(' ')].join('  '); }).join('\\n'); }"""))
    br.close()
