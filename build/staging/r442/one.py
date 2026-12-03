import json, sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    pg = br.new_page(viewport={"width": 1000, "height": 700}); pg.set_default_timeout(600000)
    pg.goto(f"http://localhost:8149/?frozen=1#v=action&bt={sys.argv[1]}&day=0", wait_until="load", timeout=150000)
    pg.wait_for_function("window.__FRAME_READY === true", timeout=300000); pg.wait_for_timeout(1500)
    print(sys.argv[1], json.dumps(pg.evaluate(open(sys.argv[2]).read())), flush=True)
    br.close()
