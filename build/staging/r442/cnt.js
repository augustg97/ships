async () => { const X = SHIPS_BT, B = X.BT, R = {};
  for (let d = 0; d < B.spec.campaign.length; d++) { X.btGoDay(d); window.__LC = {}; const t0 = performance.now(); X.btGoDay(d); R[d] = [+(performance.now()-t0).toFixed(1), window.__LC.c, window.__LC.f]; }
  const s = B.ships[0]; let t0 = performance.now(), acc = 0; for (let i = 0; i < 1e6; i++) acc += X.btElevLocal(s.tx + (i % 1000) * .05, s.tz + (i % 777) * .05);
  R.perRead_ns = (performance.now() - t0); 
  t0 = performance.now(); for (let i = 0; i < 1e4; i++) acc += X.btHullTop(s, s.tx + (i%100)*.1, s.tz, s.lh ?? s.hd); R.hullFine_us = (performance.now()-t0)/10;
  t0 = performance.now(); for (let i = 0; i < 1e4; i++) acc += X.btHullTop(s, s.tx + (i%100)*.1, s.tz, s.lh ?? s.hd, 4); R.hullCoarse_us = (performance.now()-t0)/10;
  R.loa = s.loa; return R; }
