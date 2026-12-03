import json, sys, re
from playwright.sync_api import sync_playwright
def block(path):
    s = open(path).read(); i = s.index('/* r436 A-SEPSTEP'); j = s.index('/* r437 A-FOOT', i); return s[i:j]
NEW, OLD = block('/Users/augustgweon/Ships/Research/audit-hulls.js'), block('audit-hulls.before.js')
JS = """([NEW, OLD]) => { const X = SHIPS_BT, B = X.BT, b = B.spec, bid = b.id, R = [];
  const run = (src) => { const P = []; const say = (bid, rule, detail) => P.push(detail); new Function('B', 'b', 'bid', 'say', 'SHIPS_BT', src)(B, b, bid, say, SHIPS_BT); return [window.__SEPSTEP, P]; };
  for (const planted of [false, true]) { B.sepOld = B.walkOld = planted;
    for (let d = 0; d < b.campaign.length; d++) { X.btGoDay(d); R.push({ d, planted, n: run(NEW), o: run(OLD) }); } }
  B.sepOld = B.walkOld = false; return R; }"""
port = sys.argv[1]; res = {}
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    for bid in ['armada', 'myeongnyang', 'lepanto', 'salamis']:
        pg = br.new_page(viewport={"width": 1000, "height": 700}); pg.set_default_timeout(1200000)
        pg.goto(f"http://localhost:{port}/?frozen=1#v=action&bt={bid}&day=0", wait_until="load", timeout=150000)
        pg.wait_for_function("window.__FRAME_READY === true", timeout=300000); pg.wait_for_timeout(1500)
        R = pg.evaluate(JS, [NEW, OLD]); res[bid] = R
        for r in R:
            if r['n'][1] or r['o'][1] or r['n'][0]['read']:
                print(bid, r['d'], 'PLANTED' if r['planted'] else 'clean', 'read', r['n'][0]['read'], '| new:', r['n'][1][:1], '| old:', r['o'][1][:1], flush=True)
        pg.close()
    br.close()
json.dump(res, open('rule.json', 'w'))
