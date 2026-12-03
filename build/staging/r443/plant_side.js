() => { const X = SHIPS_BT, B = X.BT;
  for (const s of B.ships) { if (s.oarU) continue; const d = s.lh !== undefined ? s.lh : s.hd, a = -Math.sin(d), c = Math.cos(d), i = B.ships.indexOf(s);
    for (let r = 4; r < 600; r += 2) for (let k = 0; k < 32; k++) { const g = k * Math.PI / 16, x = s.tx + r * Math.cos(g), z = s.tz + r * Math.sin(g);
      let side = -1e9, far = -1e9, cen = -1e9;
      for (let u = -s.loa / 2; u <= s.loa / 2; u += 1) { const px = x + a * u, pz = z + c * u;
        side = Math.max(side, X.btElevLocal(px + c * s.beam / 2, pz - a * s.beam / 2)); cen = Math.max(cen, X.btElevLocal(px, pz)); far = Math.max(far, X.btElevLocal(px - c * s.beam / 2, pz + a * s.beam / 2)); }
      for (const u of s.ends || []) cen = Math.max(cen, X.btElevLocal(x + a * u, z + c * u));
      if (side > 0.1 && cen < -0.5 && far < -0.5) { s.tx = x; s.tz = z;
        return `ship ${i} moved by hand ${r} m: one side over ground ${side.toFixed(2)} m above the water, centreline and the other side under ${Math.max(cen, far).toFixed(2)} m`; } } }
  return 'no berth found with one side alone over ground'; }
