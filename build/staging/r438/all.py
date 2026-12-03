import json, sys
from playwright.sync_api import sync_playwright
port, out = sys.argv[1], sys.argv[2]
ids = json.load(open('/Users/augustgweon/Ships/web/data/battles.json'))['battles']
res = {}
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    for b in ids:
        if not b.get('fleets') or not b.get('campaign'): continue
        pg = br.new_page(viewport={"width": 1000, "height": 700}); pg.set_default_timeout(300000)
        pg.goto(f"http://localhost:{port}/?frozen=1#v=action&bt={b['id']}&day=0", wait_until="load", timeout=150000)
        pg.wait_for_function("window.__FRAME_READY === true", timeout=300000); pg.wait_for_timeout(1500)
        res[b['id']] = {m: pg.evaluate("""(OLD) => { const X = SHIPS_BT, B = X.BT, R = []; B.soleOld = OLD;
          for (let d = 0; d < B.spec.campaign.length; d++) { X.btGoDay(d);
            const h = B.fleetHd*Math.PI/180;
            R.push(B.ships.map(s => { const hf = s.ranks ? h + s.face : h, ox = s.side ? B.sep.x : 0, oz = s.side ? B.sep.z : 0;
              const fx = B.fits && B.fits[s.fl] ? B.fits[s.fl].f(s.sx) : s.sx;
              const x0 = ox - (fx*Math.cos(hf) + s.sz*Math.sin(hf)), z0 = oz - fx*Math.sin(hf) + s.sz*Math.cos(hf);
              return [+s.tx.toFixed(1), +s.tz.toFixed(1), +s.st[0].toFixed(1), +s.st[1].toFixed(1), +(s.hd*180/Math.PI).toFixed(1), s.loa, s.shore ? 1 : 0, +Math.max(X.btHullTop(s, s.tx, s.tz, s.hd), -99).toFixed(2), s.oarU ? +X.btOarTop(s, s.tx, s.tz, s.hd).toFixed(2) : null, s.sole ? +(() => { B.soleOld = false; const v = X.btKeelTop(s, s.tx, s.tz, s.hd); B.soleOld = OLD; return v; })().toFixed(2) : null]; })); }
          return R; }""", m == "old") for m in ("old", "new")}
        print(b['id'], len(res[b['id']]), flush=True)
        pg.close()
    br.close()
json.dump(res, open(out, 'w'))
