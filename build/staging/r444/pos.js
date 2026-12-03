async () => { const X = SHIPS_BT, B = X.BT, R = {};
  const n = B.spec.campaign.length;
  for (let d = 0; d < n; d++) { X.btGoDay(d); const ms = [];
    for (let k = 0; k < 3; k++) { const t0 = performance.now(); X.btGoDay(d); ms.push(performance.now() - t0); }
    R[d] = { ms: ms.map(m => +m.toFixed(1)), pos: B.ships.map(s => [s.tx, s.tz, s.lh]) }; }
  return R; }
