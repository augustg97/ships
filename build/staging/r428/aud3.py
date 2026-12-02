import json, sys
from playwright.sync_api import sync_playwright
port = sys.argv[1]; jobs = json.loads(sys.argv[2])   # [[hash, mutateJS or ""], ...]
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    try:
        for H, M in jobs:
            pg = br.new_page(viewport={"width": 1440, "height": 900}); pg.set_default_timeout(1200000)
            pg.goto(f"http://localhost:{port}/?frozen=1#" + H, wait_until="load", timeout=150000)
            pg.wait_for_function("window.__FRAME_READY === true", timeout=300000)
            pg.wait_for_timeout(1000)
            if M: print("   planted:", pg.evaluate(M), flush=True)
            out = pg.evaluate("async () => { const s = await (await fetch('/audit-hulls.js')).text(); return (0, eval)(s); }")
            P = out.get("problems", [])
            print("==", H, "|", (M[:60] if M else "clean"), f"| {len(P)} problems", flush=True)
            for p in P: print("   ", p.get("rule"), "|", p.get("detail")[:300])
            print("   RANKS", json.dumps(pg.evaluate("() => [window.__RANKS, window.__DAYPOINT, window.__STREAMBOX, window.__STREAMSET && window.__STREAMSET.hdr, window.__ANCHORLIE, window.__STREAMRATE]")), flush=True)
            pg.close()
    finally:
        br.close()
