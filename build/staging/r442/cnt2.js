async () => { const X = SHIPS_BT, B = X.BT, R = {};
  for (const d of [2, 3]) { X.btGoDay(d); window.__LC = {}; const t0 = performance.now(); X.btGoDay(d); R[d] = [+(performance.now()-t0).toFixed(1), JSON.stringify(window.__LC)]; }
  B.lineOld = true; for (const d of [3]) { X.btGoDay(d); window.__LC = {}; const t0 = performance.now(); X.btGoDay(d); R['old' + d] = [+(performance.now()-t0).toFixed(1), JSON.stringify(window.__LC)]; }
  return R; }
