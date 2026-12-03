import json, sys
from playwright.sync_api import sync_playwright
JS = """(days) => { const X = SHIPS_BT, B = X.BT, b = B.spec, R = [];
  for (const planted of [false, true]) { B.sepOld = B.walkOld = planted;
   for (const d of days) { X.btGoDay(d); const h = B.fleetHd * Math.PI / 180;
    B.ships.forEach((s, i) => { if (!s.sep || s.lh === undefined) return;
      const [x0, z0] = s.sep.from, anc = X.btAnchored(s), prev = B.ships.slice(0, i), tx = s.tx, tz = s.tz;
      const lie = (x, z) => anc ? X.btRides(X.btStreamHere(x, z)) : X.btLies(s, h + (s.face || 0));
      const sw = anc && !B.swingOld && X.btSwing;
      const ok = (x, z) => { const L = lie(x, z); if (B.shoreGrid && !X.btAfloat(s, x, z, L)) return false;
        if (sw && B.shoreGrid && X.btSwing(s, x, z, L) > 0) return false;
        s.tx = x; s.tz = z; const A = sw ? X.btAnchorOf(s, x, z, L) : null;
        const f = prev.some(q => X.btFoul(s, L, q, q.lh) > 0 || (sw && q.anchor && (s.shore || q.shore)
          && (X.btSwingFoul(s, L, A, q, q.lh, q.anchor) > 0 || X.btOverCable(s, L, A, q, q.lh) > 0 || X.btOverCable(q, q.lh, q.anchor, s, L) > 0)));
        s.tx = tx; s.tz = tz; return !f; };
      const got = Math.hypot(tx - x0, tz - z0), row = { d, planted, i, anc, got: +got.toFixed(1) };
      for (const rho of [0, 0.5, 0.75, 1, 1.5]) { const roomy = (x, z) => { if (!ok(x, z)) return false; if (!rho) return true;
          for (let j = 0; j < 8; j++) if (!ok(x + rho * Math.sin(j * Math.PI / 4), z + rho * Math.cos(j * Math.PI / 4))) return false; return true; };
        let dmin = null; for (let r = 1; r <= got + 1 && dmin === null; r += 1) { const n = Math.max(64, Math.ceil(2 * Math.PI * r));
          for (let k = 0; k < n; k++) { const a = k * 2 * Math.PI / n; if (roomy(x0 + Math.sin(a) * r, z0 + Math.cos(a) * r)) { dmin = r; break; } } }
        row['r' + rho] = dmin; }
      R.push(row); }); } }
  B.sepOld = B.walkOld = false; return R; }"""
jobs = {'armada': [3, 8, 10], 'myeongnyang': [1, 3, 4], 'lepanto': [6, 7, 8]}
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    for bid, days in jobs.items():
        pg = br.new_page(viewport={"width": 1000, "height": 700}); pg.set_default_timeout(1200000)
        pg.goto(f"http://localhost:{sys.argv[1]}/?frozen=1#v=action&bt={bid}&day=0", wait_until="load", timeout=150000)
        pg.wait_for_function("window.__FRAME_READY === true", timeout=300000); pg.wait_for_timeout(1500)
        for r in pg.evaluate(JS, days): print(bid, json.dumps(r), flush=True)
        pg.close()
    br.close()
