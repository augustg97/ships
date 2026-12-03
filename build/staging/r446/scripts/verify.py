import json, sys
from playwright.sync_api import sync_playwright
port, tag = sys.argv[1], sys.argv[2]
OUT = "/Users/augustgweon/Ships/build/staging/r446/"
P = OUT + "p/"
res = {}
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    print("renderer:", "metal", flush=True)
    pg = br.new_page(viewport={"width": 1440, "height": 900}); pg.set_default_timeout(300000)
    pg.goto(f"http://localhost:{port}/index.html?frozen=1#e=7&t=2020&v=sea", wait_until="load", timeout=150000)
    pg.wait_for_function("window.__FRAME_READY === true", timeout=300000); pg.wait_for_timeout(1000)
    for nm in ("Aberdeen", "Rotterdam"):
        i = pg.evaluate(f"() => APP.ports.ports.findIndex(p => p.name === '{nm}')")
        pg.evaluate(f"async () => {{ await openPort(APP.ports.ports[{i}]); }}"); pg.wait_for_timeout(800)
        res[nm] = pg.evaluate("() => ({ title: document.getElementById('cTitle').textContent, rows: [...document.querySelectorAll('#cRows > *, #cRows tr')].map(e => e.textContent.trim().replace(/\\s+/g, ' ')), cite: (document.getElementById('cCite')||{}).textContent })")
        print(nm, json.dumps(res[nm]), flush=True)
        pg.screenshot(path=OUT + f"wit/card-{nm}-{tag}.png")
    pg.close()
    if len(sys.argv) > 3:
        for bid, js in (("armada", "moved.js"), ("myeongnyang", "patch.js")):
            pg = br.new_page(viewport={"width": 1000, "height": 700}); pg.set_default_timeout(600000)
            pg.goto(f"http://localhost:{port}/?frozen=1#v=action&bt={bid}&day=0", wait_until="load", timeout=150000)
            pg.wait_for_function("window.__FRAME_READY === true", timeout=300000); pg.wait_for_timeout(1500)
            res[bid] = pg.evaluate(open(P + js).read())
            if bid == "armada":
                pg.evaluate("async () => { if (APP.loadProvenance) await APP.loadProvenance(); SHIPS_BT.btGoDay(10); }"); pg.wait_for_timeout(500)
                res["rangeTitle"] = pg.evaluate("() => document.getElementById('btRange').title")
                print("rangeTitle:", res["rangeTitle"][:300], '…', len(res["rangeTitle"]), flush=True)
            print(bid, json.dumps(res[bid])[:1500], flush=True); pg.close()
    br.close()
json.dump(res, open(OUT + f"wit/verify-{tag}.json", "w"), indent=1)
