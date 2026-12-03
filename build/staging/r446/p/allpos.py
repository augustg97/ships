import json, sys
from playwright.sync_api import sync_playwright
port, out, js = sys.argv[1], sys.argv[2], open(sys.argv[3]).read()
res = {}
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    for bid in (sys.argv[4].split(',') if len(sys.argv) > 4 else ['armada', 'myeongnyang', 'lepanto', 'salamis']):
        pg = br.new_page(viewport={"width": 1000, "height": 700}); pg.set_default_timeout(600000)
        pg.goto(f"http://localhost:{port}/?frozen=1#v=action&bt={bid}&day=0", wait_until="load", timeout=150000)
        pg.wait_for_function("window.__FRAME_READY === true", timeout=300000); pg.wait_for_timeout(1500)
        res[bid] = pg.evaluate(js); print(bid, len(res[bid]), flush=True); pg.close()
    br.close()
json.dump(res, open(out, 'w'))
