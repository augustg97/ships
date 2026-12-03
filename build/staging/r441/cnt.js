() => { const X = SHIPS_BT, B = X.BT, R = {};
  // wrap the exported readers by re-running btSwingClear's logic outside: count berths by outcome on day 3
  const S = X.btSwing, C = X.btSwingClear; let nC = 0, nCheapFail = 0, nFull = 0, nFullFail = 0, tFull = 0, tCheap = 0;
  const out = {};
  for (const d of [3, 4]) { X.btGoDay(d);
    // replay: for each anchored ship, sample the berth test over the shore ring like btPlace does is hard; instead time btSwing vs btSwingClear on a grid near ship 0
    const s = B.ships[0], g = [];
    let tS = 0, tC = 0, n = 0, agree = 0;
    for (let i = -40; i <= 40; i += 2) for (let j = -40; j <= 40; j += 2) { const x = s.tx + i, z = s.tz + j, L = X.btRides(X.btStreamHere(x, z));
      if (!X.btAfloat(s, x, z, L)) continue; n++;
      let t0 = performance.now(); const a = S(s, x, z, L) <= 0; tS += performance.now() - t0;
      t0 = performance.now(); const b = C(s, x, z, L); tC += performance.now() - t0; if (a === b) agree++; }
    out[d] = { n, agree, msFull: +tS.toFixed(1), msClear: +tC.toFixed(1) };
    const t0 = performance.now(); B.swingOld = true; X.btGoDay(d); out[d].noSwing = +(performance.now() - t0).toFixed(1); B.swingOld = false;
  }
  return out; }
