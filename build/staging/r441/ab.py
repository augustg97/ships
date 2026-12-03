import json, sys
from playwright.sync_api import sync_playwright
port = sys.argv[1]; jobs = json.loads(sys.argv[2])
P = "() => { const X = SHIPS_BT, B = X.BT; B.sepOld = B.walkOld = true; X.btGoDay(B.day); return 1; }"
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    for H in jobs:
      for f in ['/r441-audit-before.js', '/audit-hulls.js']:
            pg = br.new_page(viewport={"width": 1440, "height": 900}); pg.set_default_timeout(1200000)
            pg.goto(f"http://localhost:{port}/?frozen=1#" + H, wait_until="load", timeout=150000)
            pg.wait_for_function("window.__FRAME_READY === true", timeout=300000); pg.wait_for_timeout(1000)
            pg.evaluate(P)
            out = pg.evaluate("async (f) => { const s = await (await fetch(f)).text(); return (0, eval)(s); }", f)
            P2 = [p for p in out.get("problems", []) if 'SEPSTEP' in p.get('rule', '')]
            print(H, f, json.dumps(pg.evaluate("() => window.__SEPSTEP")), [p['detail'][:300] for p in P2], flush=True)
            pg.close()
    br.close()
