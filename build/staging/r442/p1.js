() => { const X = SHIPS_BT, B = X.BT, s = B.ships[20];
  const d = s.lh !== undefined ? s.lh : s.hd, a = -Math.sin(d), c = Math.cos(d);
  const at = (u, v) => X.btElevLocal(s.tx + a*u + c*v, s.tz + c*u - a*v);
  const prof = []; for (let u = s.oarU[0]; u <= s.oarU[1]+1e-6; u += .5) prof.push([u, +at(u, s.room/2).toFixed(2), +at(u, -s.room/2).toFixed(2)]);
  const Sb = B.shoreB, cellLon = (Sb.lon1-Sb.lon0)/B.shoreW*111195*Math.cos(Sb.lat0*Math.PI/180), cellLat = (Sb.lat1-Sb.lat0)/B.shoreH*111195;
  const W = B.wideB ? [(B.wideB.lon1-B.wideB.lon0)/B.wideW*111195*Math.cos(B.wideB.lat0*Math.PI/180), (B.wideB.lat1-B.wideB.lat0)/B.wideH*111195] : null;
  const oared = B.ships.filter(q => q.oarU).map(q => +(q.oarU[1]-q.oarU[0]).toFixed(1));
  return { oarU: s.oarU, room: s.room, loa: s.loa, anch: !!s.anchored, prof, cell: [cellLon, cellLat], wide: W, banks: [Math.min(...oared), Math.max(...oared)],
    oarTop: X.btOarTop ? X.btOarTop(s, s.tx, s.tz, d) : 'n/a', exports: Object.keys(X).filter(k => /Oar|Afloat|Aground|Top/.test(k)) };
}
