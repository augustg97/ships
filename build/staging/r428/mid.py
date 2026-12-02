import json, sys
from playwright.sync_api import sync_playwright
JS = """() => { const B=SHIPS_BT.BT, KN=0.514444, K=B.ships.filter(s=>s.side===0), n=K.length;
 const cx=K.reduce((a,s)=>a+s.tx,0)/n, cz=K.reduce((a,s)=>a+s.tz,0)/n;
 const v0=SHIPS_BT.btStreamVel(0,0), v1=SHIPS_BT.btStreamVel(cx,cz);
 const per=K.map(s=>{const v=SHIPS_BT.btStreamVel(s.tx,s.tz); return +(Math.hypot(v[0],v[1])/KN).toFixed(2);});
 const d=APP.battles.battles.find(b=>b.id==='myeongnyang').campaign[B.day];
 const R=6371000, lon=d.lon - cx/(Math.PI/180*R*Math.cos(d.lat*Math.PI/180)), lat=d.lat + cz/(Math.PI/180*R);
 return {day:d.d, centre:[+cx.toFixed(0),+cz.toFixed(0)], dist:+Math.hypot(cx,cz).toFixed(0), lonlat:[+lon.toFixed(4),+lat.toFixed(4)],
   anchorKn:+(Math.hypot(...v0)/KN).toFixed(2), anchorTo:+(Math.atan2(-v0[0],v0[1])*180/Math.PI).toFixed(0),
   midKn:+(Math.hypot(...v1)/KN).toFixed(2), midTo:+(Math.atan2(-v1[0],v1[1])*180/Math.PI).toFixed(0), perShip:per,
   hdr: document.getElementById('btHour') ? document.getElementById('btHour').textContent : null}; }"""
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    for H in sys.argv[1:]:
        pg = br.new_page(viewport={"width":1440,"height":900})
        pg.goto("http://localhost:8149/?frozen=1#"+H, wait_until="load", timeout=150000)
        pg.wait_for_function("window.__FRAME_READY === true", timeout=300000); pg.wait_for_timeout(800)
        print(H, json.dumps(pg.evaluate(JS)), flush=True); pg.close()
    br.close()
