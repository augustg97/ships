#!/usr/bin/env python3
"""r425: open the Action on a hash, print the header, its tooltip's first lines, the anchor's set, then run the audit."""
import json, sys
from playwright.sync_api import sync_playwright
H = sys.argv[1]; port = sys.argv[2] if len(sys.argv) > 2 else '8149'
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    try:
        pg = br.new_page(viewport={"width": 1440, "height": 900}); pg.set_default_timeout(1200000)
        pg.goto(f"http://localhost:{port}/?frozen=1#" + H, wait_until="load", timeout=150000)
        pg.wait_for_function("window.__FRAME_READY === true", timeout=300000)
        pg.wait_for_timeout(1500)
        print('HDR', pg.evaluate("() => { const e = document.getElementById('btWind'); return [e.textContent, e.title.split('\\n\\n')[0]]; }"), flush=True)
        print('SET', pg.evaluate("() => { const B = SHIPS_BT.BT, v = SHIPS_BT.btStreamVel(0, 0); return [B.curTo * 180 / Math.PI, Math.atan2(-v[0], v[1]) * 180 / Math.PI, B.gauge, B.way]; }"), flush=True)
        run = "async () => { const s = await (await fetch('/audit-hulls.js')).text(); return (0, eval)(s); }"
        out = pg.evaluate(run)
        print(json.dumps(out.get("problems", []), indent=1))
        print(f"checked {len(out.get('rows', []))} hulls, {len(out.get('problems', []))} problems", flush=True)
        print("STREAMSET", json.dumps(pg.evaluate("() => window.__STREAMSET")), "STREAMRIDE", pg.evaluate("() => window.__STREAMRIDE"), flush=True)
    finally:
        br.close()
