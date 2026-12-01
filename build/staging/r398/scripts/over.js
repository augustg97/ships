() => { const B=SHIPS_BT.BT, L=APP.battles.battles.filter(b=>b.campaign&&b.fleets), out=[];
 const hit=(a,b)=>{ const dx=b.x-a.x,dz=b.z-a.z; if (Math.hypot(dx,dz)>(a.loa+b.loa)/2) return 0; let m=1e9;
  for (const h of [a.hd,a.hd+Math.PI/2,b.hd,b.hd+Math.PI/2]) { const u=[-Math.sin(h),Math.cos(h)], r=s=>Math.abs(u[0]*-Math.sin(s.hd)+u[1]*Math.cos(s.hd))*s.loa/2+Math.abs(u[0]*Math.cos(s.hd)+u[1]*Math.sin(s.hd))*s.beam/2;
   m=Math.min(m,r(a)+r(b)-Math.abs(dx*u[0]+dz*u[1])); } return Math.max(0,m); };
 const run=()=>{ for (let d=0; d<B.spec.campaign.length; d++) { SHIPS_BT.btGoDay(d); let n=0,w=0,dry=0; for (let i=0;i<B.ships.length;i++) { if (SHIPS_BT.btElevLocal(B.ships[i].x,B.ships[i].z)>-1.9) dry++; for (let j=0;j<i;j++) { const q=hit(B.ships[i],B.ships[j]); if (q>0.3) { n++; w=Math.max(w,q); } } } out.push(B.spec.id+' '+d+' pairs '+n+' worst '+w.toFixed(1)+' dry '+dry); } };
 return (async()=>{ for (const b of L) { SHIPS_BT.btOpen(b); for (let i=0;i<200&&b.shore&&!(B.shoreReady&&B.shoreFor);i++) await new Promise(r=>setTimeout(r,50)); await new Promise(r=>setTimeout(r,2500)); run(); } return out; })(); }
