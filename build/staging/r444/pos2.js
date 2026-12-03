async () => { const X = SHIPS_BT, B = X.BT, R = {};
  const n = B.spec.campaign.length;
  for (let d = 0; d < n; d++) { X.btGoDay(d);
    const E = B.ships.filter(s => s.side === 1), near = [];
    for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) { const dd = Math.hypot(E[i].sx - E[j].sx, E[i].sz - E[j].sz); if (dd < 60) near.push([i, j, +dd.toFixed(1)]); }
    let mn = 1e9; for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) mn = Math.min(mn, Math.hypot(E[i].tx - E[j].tx, E[i].tz - E[j].tz));
    R[d] = { room: JSON.parse(JSON.stringify(B.room || {})), nearStations: near, minPlaced: +mn.toFixed(1), anchored: B.ships.filter(s => X.btAnchored(s)).length, pos: B.ships.map(s => [s.tx, s.tz, s.lh]) }; }
  return R; }
