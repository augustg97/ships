import json, sys, time
from playwright.sync_api import sync_playwright
port, out = sys.argv[1], sys.argv[2]
JS = r"""() => { const X = SHIPS_BT, B = X.BT, R = {}, n = B.spec.campaign.length;
  for (const old of [true, false]) { B.moorOld = B.roomOld = old;
   for (let d = 0; d < n; d++) { const t0 = performance.now(); X.btGoDay(d); const ms = performance.now() - t0;
    const A = B.ships.map((s, i) => ({ s, i })).filter(o => X.btAnchored(o.s)).map(o => ({ ...o, A: X.btAnchorOf(o.s, o.s.tx, o.s.tz, o.s.lh) }));
    const foul = [], over = [], ground = [];
    A.forEach(a => { const g = X.btSwing(a.s, a.s.tx, a.s.tz, a.s.lh); if (g > 0) ground.push([a.i, +g.toFixed(2)]); });
    for (let p = 0; p < A.length; p++) for (let q = p + 1; q < A.length; q++) { const a = A[p], c = A[q];
      if (a.s.side === c.s.side) { const w = X.btSwingFoul(a.s, a.s.lh, a.A, c.s, c.s.lh, c.A); if (w > 0) foul.push([a.i, c.i, a.s.side, +w.toFixed(1)]); }
      for (const [x, y] of [[a, c], [c, a]]) { const ov = X.btOverCable(x.s, x.s.lh, x.A, y.s, y.s.lh); if (ov > 0) over.push([x.i, y.i, x.s.side, +ov.toFixed(1)]); } }
    const near = B.ships.map((s, i) => { let m = 1e9; B.ships.forEach((q, j) => { if (j !== i && q.side === s.side) m = Math.min(m, Math.hypot(q.tx - s.tx, q.tz - s.tz)); }); return +m.toFixed(1); });
    R[(old ? 'old' : 'new') + d] = { d: B.spec.campaign[d].d, ms: +ms.toFixed(1), n: A.length, room: { ...(B.room || {}) }, foul, over, ground,
      off: +B.ships.reduce((t, s) => t + Math.hypot(s.tx - s.st[0], s.tz - s.st[1]), 0).toFixed(1),
      pos: B.ships.map(s => [+s.tx.toFixed(2), +s.tz.toFixed(2), +s.lh.toFixed(4)]), near };
   } }
  B.moorOld = B.roomOld = false; return R; }"""
res = {}
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    for bid in ['armada', 'myeongnyang', 'lepanto', 'salamis']:
        pg = br.new_page(viewport={"width": 1000, "height": 700}); pg.set_default_timeout(300000)
        pg.goto(f"http://localhost:{port}/?frozen=1#v=action&bt={bid}&day=0", wait_until="load", timeout=150000)
        pg.wait_for_function("window.__FRAME_READY === true", timeout=300000); pg.wait_for_timeout(1500)
        res[bid] = pg.evaluate(JS); print(bid, flush=True); pg.close()
    br.close()
json.dump(res, open(out, 'w'))
for bid, R in res.items():
    n = len(R) // 2
    for d in range(n):
        o, w = R['old%d' % d], R['new%d' % d]
        if o['pos'] == w['pos'] and not o['n']: continue
        import math
        mv = [(i, round(math.hypot(a[0]-b[0], a[1]-b[1]), 1)) for i, (a, b) in enumerate(zip(o['pos'], w['pos'])) if a != b]
        cnt = lambda r, sd: (len([x for x in r['foul'] if x[2] == sd]), len([x for x in r['over'] if x[2] == sd]))
        print(bid, d, o['d'], 'anch', w['n'], 'room', w['room'], '| foul,over side0', cnt(o, 0), '->', cnt(w, 0), 'side1', cnt(o, 1), '->', cnt(w, 1),
              '| ground', len(o['ground']), '->', len(w['ground']), '| moved', len(mv), 'max', max([m[1] for m in mv] or [0]),
              '| nearest-neighbour min', min(o['near']), '->', min(w['near']), '| off-station', o['off'], '->', w['off'], '| ms', o['ms'], '->', w['ms'])
