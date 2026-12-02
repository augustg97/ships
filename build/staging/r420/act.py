#!/usr/bin/env python3
"""r420: open the Action at Myeongnyang, read the header on each battle day, then run the audit."""
import json, sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    try:
        pg = br.new_page(viewport={"width": 1440, "height": 900}); pg.set_default_timeout(1200000)
        pg.goto("http://localhost:8149/?frozen=1#v=action&bt=myeongnyang&day=3", wait_until="load", timeout=150000)
        pg.wait_for_function("window.__FRAME_READY === true", timeout=200000)
        t = pg.evaluate("""async () => { const r = {}, wait = () => new Promise(q => setTimeout(q, 600));
          for (let i = 2; i <= 6; i++) { SHIPS_BT.btGoDay(i); await wait();
            const w = document.getElementById('btWind'); r[i] = [document.getElementById('btDate').textContent, w.textContent, w.title.slice(0, 80), SHIPS_BT.BT.gauge, SHIPS_BT.BT.curMs.toFixed(3)]; }
          SHIPS_BT.btGoDay(3); await wait(); return r; }""")
        print(json.dumps(t), flush=True)
        out = pg.evaluate("async () => { const s = await (await fetch('/audit-hulls.js')).text(); return (0, eval)(s); }")
    finally:
        br.close()
print(json.dumps(out.get("problems", []), indent=1))
print(f"checked {len(out.get('rows', []))} hulls, {len(out.get('problems', []))} problems", file=sys.stderr)
