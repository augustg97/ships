import json, sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    for bid in ['armada', 'myeongnyang', 'lepanto', 'salamis']:
        pg = br.new_page(viewport={"width": 1000, "height": 700}); pg.set_default_timeout(600000)
        pg.goto(f"http://localhost:8149/?frozen=1#v=action&bt={bid}&day=0", wait_until="load", timeout=150000)
        pg.wait_for_function("window.__FRAME_READY === true", timeout=300000); pg.wait_for_timeout(1500)
        print(bid, json.dumps(pg.evaluate(open(sys.argv[1]).read())), flush=True); pg.close()
    br.close()
