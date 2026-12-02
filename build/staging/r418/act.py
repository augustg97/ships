#!/usr/bin/env python3
"""r418: open the Action on the Armada, go to a fire day and a day without, read SHIP_LIGHT's lit count after a drawn frame, then run the audit on day 9."""
import json, sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    try:
        pg = br.new_page(viewport={"width": 1440, "height": 900}); pg.set_default_timeout(1200000)
        pg.goto("http://localhost:8149/?frozen=1#v=action&bt=armada&day=7", wait_until="load", timeout=150000)
        pg.wait_for_function("window.__FRAME_READY === true", timeout=200000)
        t = pg.evaluate("""async () => { const B = SHIPS_BT.BT, r = {}, wait = () => new Promise(q => setTimeout(q, 800));
          const ship = () => SHIPS_HULL.SHIP_LIGHT.uFire.value.filter(v => v.w > 0).length, sea = () => B.sea.material.uniforms.uFire.value.filter(v => v.w > 0).length;
          SHIPS_BT.btGoDay(8); await wait(); r.d8 = [sea(), ship()];
          SHIPS_BT.btGoDay(10); await wait(); r.d10 = [sea(), ship()];
          SHIPS_BT.btGoDay(9); await wait(); r.d9 = [sea(), ship()];
          r.same = SHIPS_HULL.SHIP_LIGHT.uFire.value.every((v, i) => Math.hypot(v.x - B.sea.material.uniforms.uFire.value[i].x, v.z - B.sea.material.uniforms.uFire.value[i].z) < 30);
          return r; }""")
        print(json.dumps(t), flush=True)
        out = pg.evaluate("async () => { const s = await (await fetch('/audit-hulls.js')).text(); return (0, eval)(s); }")
    finally:
        br.close()
print(json.dumps(out.get("problems", []), indent=1))
print(f"checked {len(out.get('rows', []))} hulls, {len(out.get('problems', []))} problems", file=sys.stderr)
