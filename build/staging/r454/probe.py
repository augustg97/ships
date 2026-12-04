import json, sys
from playwright.sync_api import sync_playwright
port, out = sys.argv[1], sys.argv[2]
JS = """async () => { const B = SHIPS_BT.BT, R = {};
  for (const b of APP.battles.battles.filter(q => q.campaign && q.fleets)) {
    SHIPS_BT.btOpen(b);
    for (let w = 0; w < 600 && !(B.shoreReady && B.shoreFor === b.id); w++) await new Promise(r => setTimeout(r, 50));
    const days = [];
    for (let d = 0; d < b.campaign.length; d++) { SHIPS_BT.btGoDay(d);
      days.push({d: b.campaign[d].d, patch: B.shoreSpec ? B.shoreSpec.src : null, grid: !!B.shoreGrid,
        ships: B.ships.map(s => [s.side, s.tx, s.tz])}); }
    R[b.id] = days; }
  return R; }"""
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    pg = br.new_page(viewport={"width": 1440, "height": 900}); pg.set_default_timeout(900000)
    pg.goto(f"http://localhost:{port}/?frozen=1#v=action&bt=armada&day=0", wait_until="load", timeout=150000)
    pg.wait_for_function("window.__FRAME_READY === true", timeout=300000); pg.wait_for_timeout(1500)
    r = pg.evaluate(JS)
    json.dump(r, open(out, "w"))
    print({k: len(v) for k, v in r.items()})
    br.close()
