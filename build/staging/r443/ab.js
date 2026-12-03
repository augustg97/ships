async () => { const X = SHIPS_BT, B = X.BT, R = {};
  for (const mode of ['old', 'new', 'old', 'new']) { B.areaOld = B.orderOld = mode === 'old';
    for (const d of DAYS) { X.btGoDay(d); const ms = []; for (let k = 0; k < 3; k++) { const t0 = performance.now(); X.btGoDay(d); ms.push(performance.now() - t0); }
      (R[mode + d] = R[mode + d] || []).push(+Math.min(...ms).toFixed(1)); } }
  B.areaOld = B.orderOld = false; return R; }
