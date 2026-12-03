import json, sys
from playwright.sync_api import sync_playwright
port, hashp, js = sys.argv[1], sys.argv[2], open(sys.argv[3]).read()
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    pg = br.new_page(viewport={"width": 1000, "height": 700}); pg.set_default_timeout(600000)
    pg.goto(f"http://localhost:{port}/?frozen=1#" + hashp, wait_until="load", timeout=150000)
    pg.wait_for_function("window.__FRAME_READY === true", timeout=300000); pg.wait_for_timeout(1500)
    print(json.dumps(pg.evaluate(js), indent=1))
    br.close()
