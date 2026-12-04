import json, sys
from playwright.sync_api import sync_playwright
port = sys.argv[1]
JS = """async () => { const B = SHIPS_BT.BT; const b = APP.battles.battles.find(q => q.id === 'salamis');
  SHIPS_BT.btOpen(b);
  for (let w = 0; w < 600 && !(B.shoreReady && B.shoreFor === b.id); w++) await new Promise(r => setTimeout(r, 50));
  const i = b.campaign.findIndex(d => d.d === 'Afternoon'); SHIPS_BT.btGoDay(i);
  const S1 = B.ships.filter(s => s.side === 1), s0 = S1[0], h = B.fleetHd * Math.PI / 180, hf = s0.ranks ? h + s0.face : h;
  const pts = [320, 330, 340].map(u => { const x = B.sep.x - u * Math.cos(hf), z = B.sep.z - u * Math.sin(hf);
    const lat = B.dayLatR + z / 6371000, lon = B.dayLonR - x / (6371000 * Math.cos(lat)); return [u, (lon * 57.2958).toFixed(5), (lat * 57.2958).toFixed(5)]; });
  return JSON.stringify([B.fits, pts], (k, v) => typeof v === 'function' ? undefined : v); }"""
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    pg = br.new_page(viewport={"width": 1440, "height": 900}); pg.set_default_timeout(600000)
    pg.goto(f"http://localhost:{port}/?frozen=1#v=action&bt=armada&day=0", wait_until="load", timeout=150000)
    pg.wait_for_function("window.__FRAME_READY === true", timeout=300000); pg.wait_for_timeout(1000)
    print(port, pg.evaluate(JS)); br.close()
