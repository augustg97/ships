import json, sys
from playwright.sync_api import sync_playwright
JS = """async () => { const out=[]; const R=6371000;
 for (const b of APP.battles.battles.filter(q=>q.campaign&&q.fleets&&q.shore)) {
   SHIPS_BT.btOpen(b); for (let i=0;i<400&&!(SHIPS_BT.BT.shoreReady&&SHIPS_BT.BT.shoreFor===b.id);i++) await new Promise(r=>setTimeout(r,25));
   for (let i=0;i<b.campaign.length;i++) { SHIPS_BT.btGoDay(i); const B=SHIPS_BT.BT, d=b.campaign[i];
     const K=B.ships.filter(s=>s.fl===0), F=B.fits&&B.fits[0];
     if (!F) { out.push([b.id,i,d.d,0]); continue; }
     const m0=K.reduce((a,s)=>a+s.sx,0)/K.length, m1=K.reduce((a,s)=>a+F.f(s.sx),0)/K.length, u=m1-m0;
     const hf=B.fleetHd*Math.PI/180+(K[0].ranks?K[0].face:0), dx=-u*Math.cos(hf), dz=-u*Math.sin(hf);
     const lon=d.lon - dx/(R*Math.cos(d.lat*Math.PI/180))*180/Math.PI, lat=d.lat + dz/R*180/Math.PI;
     out.push([b.id,i,d.d,+u.toFixed(1),+lon.toFixed(5),+lat.toFixed(5),B.fleetHd,F.shift??null,F.scale??null]); } }
 return out; }"""
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    pg = br.new_page(viewport={"width":1440,"height":900})
    pg.goto(f"http://localhost:{sys.argv[1]}/?frozen=1#v=action&bt=salamis&day=5", wait_until="load", timeout=150000)
    pg.wait_for_function("window.__FRAME_READY === true", timeout=300000); pg.wait_for_timeout(800)
    for r in pg.evaluate(JS): print(json.dumps(r, ensure_ascii=False))
    br.close()
