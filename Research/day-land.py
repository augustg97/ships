"""r449: does any ship, on any day of any battle, stand on land that the app does not draw?

The audit's shore rules (A-FLEET's 'no fleet on land', A-SHORESTEP, A-FOOT) read the battle's own shore patch, so a day whose
position lies outside the patch is tested against nothing. Until r449 the Armada's 30 July stood at Lizard Point, one of its 22
ships on the Lizard itself, and no rule could see it. This reads every ship's placed station out of the page (headed, Metal),
turns it to lon/lat through the day's anchor (+x is west, +z is north), and reads GEBCO 2026 (15 arc seconds) under it.
A ship inside the battle's patch is left to the audit, which reads the patch the app draws.

  "$PY" Research/day-land.py 8149 [out.json]      exits 1 when any ship outside a patch stands on GEBCO land
"""
import json, math, sys
from playwright.sync_api import sync_playwright
port = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else None
src = open('/Users/augustgweon/Ships/Research/sea-fetch.py').read().split('import base64, os')[0]
argv = sys.argv; sys.argv = [argv[0]]; G = {}; exec(src, G); sys.argv = argv; gebco = G['gebco']
JS = """(bid) => { const B = SHIPS_BT.BT; const b = APP.battles.battles.find(x => x.id === bid);
  SHIPS_BT.btOpen(b); const out = [];
  for (let d = 0; d < b.campaign.length; d++) { SHIPS_BT.btGoDay(d);
    out.push({d: b.campaign[d].d, lon: b.campaign[d].lon, lat: b.campaign[d].lat, ships: B.ships.map(s => [s.side, s.tx, s.tz])}); }
  return {shore: b.shore ? [b.shore.lon0, b.shore.lat0, b.shore.lon1, b.shore.lat1] : null,
          wide: b.shore && b.shore.wide ? [b.shore.wide.lon0, b.shore.wide.lat0, b.shore.wide.lon1, b.shore.wide.lat1] : null, days: out}; }"""
def ll(lon0, lat0, x, z): return lon0 - x / (111320 * math.cos(math.radians(lat0))), lat0 + z / 111200
inside = lambda B, p: B and B[0] <= p[0] <= B[2] and B[1] <= p[1] <= B[3]
R = {}; bad = 0
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    pg = br.new_page(viewport={"width": 1200, "height": 800}); pg.set_default_timeout(600000)
    pg.goto(f"http://localhost:{port}/?frozen=1#v=action&bt=armada&day=0", wait_until="load", timeout=150000)
    pg.wait_for_function("window.__FRAME_READY === true", timeout=300000); pg.wait_for_timeout(1000)
    ids = pg.evaluate("() => APP.battles.battles.filter(b => (b.campaign || []).length).map(b => b.id)")
    for bid in ids:
        r = pg.evaluate(JS, bid); R[bid] = r
        for d in r['days']:
            pts = [ll(d['lon'], d['lat'], s[1], s[2]) for s in d['ships']]
            out_p = [p for p in pts if not inside(r['shore'], p) and not inside(r['wide'], p)]
            on = [p for p in out_p if gebco(*p) > 0]
            bad += len(on)
            print(f"{bid:12s} {d['d']:24s} ships {len(pts):3d} outside the patches {len(out_p):3d} on GEBCO land {len(on)}" + (f"  e.g. {on[0][0]:.4f} {on[0][1]:.4f}" if on else ''), flush=True)
    br.close()
if out: json.dump(R, open(out, 'w'))
print('ships on undrawn land:', bad); sys.exit(1 if bad else 0)
