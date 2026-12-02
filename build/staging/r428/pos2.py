import json, sys
from playwright.sync_api import sync_playwright
JS = """() => { const B=SHIPS_BT.BT, KN=0.514444, d=B.curDay, R=6371000, cl=Math.cos(d.lat*Math.PI/180);
 const ll = s => [+(d.lon - s.tx/(Math.PI/180*R*cl)).toFixed(5), +(d.lat + s.tz/(Math.PI/180*R)).toFixed(5)];
 const K=B.ships.filter(s=>s.side===0), J=B.ships.filter(s=>s.side===1);
 const mid = A => { const n=A.length, x=A.reduce((a,s)=>a+s.tx,0)/n, z=A.reduce((a,s)=>a+s.tz,0)/n; return [x,z]; };
 const [kx,kz]=mid(K), v=SHIPS_BT.btStreamVel(kx,kz);
 // the vanguard's nearest ship to any Korean ship
 let dmin=1e9; J.forEach(j=>K.forEach(k=>{dmin=Math.min(dmin,Math.hypot(j.tx-k.tx,j.tz-k.tz));}));
 const per=K.map(s=>{const v=SHIPS_BT.btStreamVel(s.tx,s.tz); return [+(Math.hypot(v[0],v[1])/KN).toFixed(2), +((Math.atan2(-v[0],v[1])*180/Math.PI+360)%360).toFixed(0)];});
 return {per, tws:B.tws, wd:d.w, N:B.strm&&B.strm.N, cell:B.strm&&B.strm.cell, x0:B.strm&&B.strm.x0, day:d.d, anchor:[d.lon,d.lat], kor:K.map(ll), korHd:K.map(s=>+((s.hd*180/Math.PI+3600)%360).toFixed(1)), jap:J.map(ll),
   korMidFromAnchor:[+kx.toFixed(0),+kz.toFixed(0)], midKn:+(Math.hypot(...v)/KN).toFixed(2), midTo:+((Math.atan2(-v[0],v[1])*180/Math.PI+360)%360).toFixed(0),
   curKn:+(B.curMs/KN).toFixed(2), curTo:+((B.curTo*180/Math.PI+360)%360).toFixed(0), gauge:B.gauge, way:B.way, fits:B.fits, nearest:+dmin.toFixed(0),
   hdr:(document.getElementById('btWind')||{}).textContent, fetch:d.fetch}; }"""
port=sys.argv[1]
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    for H in sys.argv[2:]:
        pg = br.new_page(viewport={"width":1440,"height":900})
        pg.goto(f"http://localhost:{port}/?frozen=1#"+H, wait_until="load", timeout=150000)
        pg.wait_for_function("window.__FRAME_READY === true", timeout=300000); pg.wait_for_timeout(800)
        print(json.dumps(pg.evaluate(JS)), flush=True); pg.close()
    br.close()
