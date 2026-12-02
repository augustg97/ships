#!/usr/bin/env python3
"""r425: the stream field's direction at the anchor, the neck and across the neck, for the record's set and rotated edge sets."""
import json, sys
from playwright.sync_api import sync_playwright
port = sys.argv[1] if len(sys.argv) > 1 else '8149'
JS = """async (day) => {
  const M = SHIPS_BT, B = M.BT, d = B.spec.campaign[day];
  const R = 6371000, loc = (lon, lat) => [-(lon - d.lon) * Math.PI / 180 * R * Math.cos(lat * Math.PI / 180), (lat - d.lat) * Math.PI / 180 * R];
  const dir = v => (Math.atan2(-v[0], v[1]) * 180 / Math.PI + 360) % 360, kn = v => Math.hypot(v[0], v[1]) / 0.5144;
  const P = { anchor: [d.lon, d.lat], neck: [126.3039, 34.5711], fight: [126.296, 34.582], elon: [d.elon, d.elat] };
  const out = { day, cs: d.cs, ck: d.ck, rows: [] };
  const save = B.curTo;
  for (const cs of [d.cs - 40, d.cs - 20, d.cs, d.cs + 20, d.cs + 40]) {
    B.curTo = cs * Math.PI / 180; M.btStreamField(d);
    const r = { edge: cs };
    for (const [n, p] of Object.entries(P)) { const [x, z] = loc(...p), v = M.btStreamVel(x, z); r[n] = [+dir(v).toFixed(1), +kn(v).toFixed(2)]; }
    /* a transect across the neck, perpendicular to the record's set: flux-weighted mean direction */
    const [nx, nz] = loc(...P.neck), px = Math.cos(d.cs * Math.PI / 180), pz = Math.sin(d.cs * Math.PI / 180);
    let ax = 0, az = 0, q = 0, wet = 0;
    for (let s = -400; s <= 400; s += 10) { const x = nx + px * s, z = nz + pz * s; if (M.btShoreElev(d.lon - x / (R * Math.cos(d.lat * Math.PI / 180)) * 180 / Math.PI, d.lat + z / R * 180 / Math.PI) > 0) continue; const v = M.btStreamVel(x, z); ax += v[0]; az += v[1]; q += Math.hypot(...v); wet++; }
    r.neckSection = [+dir([ax, az]).toFixed(1), wet * 10];
    out.rows.push(r);
  }
  B.curTo = save; M.btStreamField(d);
  return out;
}"""
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    try:
        for day in (3, 6):
            pg = br.new_page(viewport={"width": 1200, "height": 800}); pg.set_default_timeout(600000)
            pg.goto(f"http://localhost:{port}/?frozen=1#v=action&bt=myeongnyang&day={day}", wait_until="load", timeout=150000)
            pg.wait_for_function("window.__FRAME_READY === true", timeout=300000)
            print(json.dumps(pg.evaluate(JS, day)), flush=True)
            pg.close()
    finally:
        br.close()
