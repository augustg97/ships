async () => { const X = SHIPS_BT, B = X.BT, R = {};
  for (const old of [false, true, false, true]) { B.lineOld = old; for (const d of [3, 4]) { X.btGoDay(d); const ms = []; for (let k = 0; k < 3; k++) { const t0 = performance.now(); X.btGoDay(d); ms.push(performance.now()-t0); } (R[(old ? 'old' : 'new') + d] = R[(old ? 'old' : 'new') + d] || []).push(+Math.min(...ms).toFixed(1)); } }
  return R; }
