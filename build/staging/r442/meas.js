async () => { const X = SHIPS_BT, B = X.BT, R = {};
  const n = B.spec.campaign.length;
  for (let d = 0; d < n; d++) { X.btGoDay(d); const ms = [];
    for (let k = 0; k < 3; k++) { const t0 = performance.now(); X.btGoDay(d); ms.push(performance.now() - t0); }
    const bl = [], hs = [];
    B.ships.forEach((s, i) => { const h = s.lh !== undefined ? s.lh : s.hd, a = -Math.sin(h), c = Math.cos(h);
      const at = (u, v) => X.btElevLocal(s.tx + a*u + c*v, s.tz + c*u - a*v);
      if (s.oarU) { let t = -1e9, w = 0; for (let u = s.oarU[0]; u <= s.oarU[1] + 1e-6; u += .5) for (const v of [-s.room/2, s.room/2]) { const e = at(u, v); if (e > t) { t = e; w = [+u.toFixed(1), v > 0 ? 'P' : 'S']; } }
        if (t > -.5) bl.push([i, +t.toFixed(2), w, +X.btOarTop(s, s.tx, s.tz, h).toFixed(2)]); }
      { let t = -1e9, w = 0; for (let u = -s.loa/2; u <= s.loa/2 + 1e-6; u += .5) for (const v of [-s.beam/2, s.beam/2]) { const e = at(u, v); if (e > t) { t = e; w = [+u.toFixed(1), v > 0 ? 'P' : 'S']; } }
        if (t > -.5) hs.push([i, +t.toFixed(2), w, +X.btHullTop(s, s.tx, s.tz, h).toFixed(2)]); }
    });
    R[d] = { ms: ms.map(m => +m.toFixed(1)), pos: B.ships.map(s => [s.tx, s.tz, s.lh]), bl, hs }; }
  return R; }
