async () => { const X = SHIPS_BT, B = X.BT, R = [];
  for (let d = 0; d < B.spec.campaign.length; d++) { X.btGoDay(d);
    if (!B.shoreGrid) { R.push({ d, noGrid: true }); continue; }
    const h = B.fleetHd * Math.PI / 180, FI = B.file, by = {};
    B.ships.forEach(s => (by[s.fl] = by[s.fl] || []).push(s));
    for (const fl in by) { const S = by[fl], s0 = S[0];
      if (FI && FI.side === s0.side && s0.ranks) continue;
      const hf = s0.ranks ? h + s0.face : h, c = Math.cos(hf), sn = Math.sin(hf);
      const ox = s0.side === 0 ? 0 : B.sep.x, oz = s0.side === 0 ? 0 : B.sep.z;
      const big = S.reduce((a, b) => (b.loa > a.loa ? b : a));
      const wet = u => X.btAfloat(big, ox - u * c, oz - u * sn, hf);
      let lo = Infinity, hi = -Infinity; S.forEach(s => { const x = s.sx * (B.room[s.side] || 1); lo = Math.min(lo, x); hi = Math.max(hi, x); });
      const dry = [];
      for (let u = Math.floor(lo / 10) * 10; u <= hi; u += 10) if (!wet(u)) dry.push([u, +X.btElevLocal(ox - u * c, oz - u * sn).toFixed(2)]);
      R.push({ d, fl, side: s0.side, lo: +lo.toFixed(1), hi: +hi.toFixed(1), big: big.loa, draught: big.draught, fit: B.fits && B.fits[fl] ? { a: B.fits[fl].a, b: B.fits[fl].b } : null, dry });
    } }
  // Gravelines: who the ground moved, English and Spanish
  return R; }
