import json, sys
from playwright.sync_api import sync_playwright
port, out = sys.argv[1], sys.argv[2]
JS = r"""([days]) => { const X = SHIPS_BT, B = X.BT, R = {};
  for (const old of [true, false]) { B.moorOld = old;
   for (const d of days) { X.btGoDay(d);
    const A = B.ships.map((s, i) => ({ s, i })).filter(o => X.btAnchored(o.s)).map(o => ({ ...o, A: X.btAnchorOf(o.s, o.s.tx, o.s.tz, o.s.lh), m: X.btMoored(o.s) }));
    const foul = [], over = [], ground = [];
    A.forEach(a => { const g = X.btSwing(a.s, a.s.tx, a.s.tz, a.s.lh); if (g > 0) ground.push([a.i, +g.toFixed(2)]); });
    for (let p = 0; p < A.length; p++) for (let q = p + 1; q < A.length; q++) { const a = A[p], c = A[q];
      if (a.s.side === c.s.side) { const w = X.btSwingFoul(a.s, a.s.lh, a.A, c.s, c.s.lh, c.A); if (w > 0) foul.push([a.i, c.i, a.s.side, +w.toFixed(1)]); }
      for (const [x, y] of [[a, c], [c, a]]) { const ov = X.btOverCable(x.s, x.s.lh, x.A, y.s, y.s.lh); if (ov > 0) over.push([x.i, y.i, x.s.side, +ov.toFixed(1)]); } }
    R[(old ? 'old' : 'new') + d] = { n: A.length, moored: A.filter(a => a.m).length, r: A.map(a => +a.A[2].toFixed(1)), foul, over, ground,
      pos: B.ships.map(s => [+s.tx.toFixed(2), +s.tz.toFixed(2), +s.lh.toFixed(4)]) };
   } }
  B.moorOld = false; return R; }"""
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    pg = br.new_page(viewport={"width": 1000, "height": 700}); pg.set_default_timeout(300000)
    pg.goto(f"http://localhost:{port}/?frozen=1#v=action&bt=armada&day=0", wait_until="load", timeout=150000)
    pg.wait_for_function("window.__FRAME_READY === true", timeout=300000); pg.wait_for_timeout(1500)
    res = pg.evaluate(JS, [[7, 8, 9]]); br.close()
json.dump(res, open(out, 'w'))
for k, r in res.items():
    bys = lambda L, sd: [x for x in L if x[2] == sd]
    print(k, 'anchored', r['n'], 'moored', r['moored'], 'r', min(r['r']), max(r['r']), 'ground', r['ground'],
          '| foul Armada', len(bys(r['foul'], 0)), max([x[3] for x in bys(r['foul'], 0)] or [0]), 'English', len(bys(r['foul'], 1)), max([x[3] for x in bys(r['foul'], 1)] or [0]),
          '| over cable: Armada cables', len(bys(r['over'], 0)), max([x[3] for x in bys(r['over'], 0)] or [0]), 'English cables', len(bys(r['over'], 1)))
for d in (7, 8, 9): print(d, 'positions identical', res['old%d' % d]['pos'] == res['new%d' % d]['pos'])
