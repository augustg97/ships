#!/usr/bin/env python3
"""r423: open the Action on a hash, run the audit, print A-STREAMRIDE's reading; then probe each ship's water and oar speed,
step the battle SIM seconds and screenshot it (witness of the drift)."""
import json, sys
from playwright.sync_api import sync_playwright
H = sys.argv[1]; port = sys.argv[2] if len(sys.argv) > 2 else '8149'; SIM = float(sys.argv[3]) if len(sys.argv) > 3 else 0; shot = sys.argv[4] if len(sys.argv) > 4 else None
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    try:
        pg = br.new_page(viewport={"width": 1440, "height": 900}); pg.set_default_timeout(1200000)
        pg.goto(f"http://localhost:{port}/?frozen=1#" + H, wait_until="load", timeout=150000)
        pg.wait_for_function("window.__FRAME_READY === true", timeout=300000)
        print('anchor field dir', pg.evaluate("() => { const B = SHIPS_BT.BT, v = SHIPS_BT.btStreamVel(0, 0); return [Math.atan2(-v[0], v[1]) * 180 / Math.PI, B.curTo * 180 / Math.PI, Math.hypot(...v) / 0.5144, B.way, B.day]; }"), flush=True)
        probe = """() => { const B = SHIPS_BT.BT; return B.ships.map((s, i) => { const v = SHIPS_BT.btStreamVel(s.x, s.z);
          return [i, s.side, Math.round(s.x), Math.round(s.z), +(Math.hypot(v[0], v[1]) / 0.5144).toFixed(2), +(B.curMs / 0.5144).toFixed(2), +(s.spd / 0.5144).toFixed(2), Math.round(s.hd * 180 / Math.PI)]; }); }"""
        P = pg.evaluate(probe)
        print('i side x z water_kn day_kn spd_kn hd'); [print(*r) for r in P]
        if SIM > 0:
            pg.evaluate(f"() => {{ for (let k = 0; k < {int(SIM / 0.5)}; k++) SHIPS_BT.btFrame(performance.now(), 0.5); }}")
            P2 = pg.evaluate(probe)
            print('after', SIM, 's'); [print(*r, ' moved', round(((a[2]-r[2])**2+(a[3]-r[3])**2)**.5)) for a, r in zip(P, P2)]
            pg.wait_for_timeout(1500)
            if shot: pg.screenshot(path=shot, type='jpeg', quality=88)
        run = "async () => { const s = await (await fetch('/audit-hulls.js')).text(); return (0, eval)(s); }"
        out = pg.evaluate(run)
        print(json.dumps(out.get("problems", []), indent=1))
        print(f"checked {len(out.get('rows', []))} hulls, {len(out.get('problems', []))} problems", flush=True)
        print("STREAMRIDE", pg.evaluate("() => window.__STREAMRIDE"), flush=True)
    finally:
        br.close()
