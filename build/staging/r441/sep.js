() => { const X = SHIPS_BT, B = X.BT, h = B.fleetHd * Math.PI / 180, i = 2, s = B.ships[i];
  const out = { sep: s.sep, shore: s.shore, anchored: X.btAnchored(s), st: s.st };
  if (!s.sep) return out;
  const [x0, z0] = s.sep.from, prev = B.ships.slice(0, i), tx = s.tx, tz = s.tz;
  const lie = (x, z) => X.btRides(X.btStreamHere(x, z));
  const why = (x, z) => { const L = lie(x, z), r = {};
    r.afloat = X.btAfloat(s, x, z, L); r.swing = +X.btSwing(s, x, z, L).toFixed(2);
    s.tx = x; s.tz = z; const A = X.btAnchorOf(s, x, z, L);
    r.foul = prev.map((q, j) => [j, +X.btFoul(s, L, q, q.lh).toFixed(2), q.anchor && (s.shore || q.shore) ? +X.btSwingFoul(s, L, A, q, q.lh, q.anchor).toFixed(2) : null,
       q.anchor && (s.shore||q.shore) ? +X.btOverCable(s, L, A, q, q.lh).toFixed(2) : null, q.anchor && (s.shore||q.shore) ? +X.btOverCable(q, q.lh, q.anchor, s, L).toFixed(2) : null]).filter(f => f[1] > 0 || f[2] > 0 || f[3] > 0 || f[4] > 0);
    s.tx = tx; s.tz = tz; return r; };
  out.atFrom = why(x0, z0); out.atTo = why(tx, tz);
  // grid of the audit's test around x0
  const grid = [];
  for (let r = 1; r <= 9; r++) { const n = Math.max(64, Math.ceil(2 * Math.PI * r)); let ok = 0, first = null;
    for (let k = 0; k < n; k++) { const a = k * 2 * Math.PI / n, x = x0 + Math.sin(a) * r, z = z0 + Math.cos(a) * r, w = why(x, z);
      const good = w.afloat && w.swing <= 0 && !w.foul.length; if (good) { ok++; if (!first) first = [+(a*180/Math.PI).toFixed(1), w]; } }
    grid.push([r, n, ok, first]); }
  out.grid = grid;
  // btPlace's candidates at r=2,4,6,8
  const bp = [];
  for (let r = 2; r <= 8; r += 2) { const n = Math.max(8, Math.ceil(Math.PI * r));
    for (let k = 0; k < n; k++) { const a = h + Math.PI * (1 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 2 / n);
      const x = x0 - Math.sin(a) * r, z = z0 + Math.cos(a) * r, w = why(x, z); bp.push([r, k, w.afloat, w.swing, JSON.stringify(w.foul)]); } }
  out.bp = bp; out.moved = Math.hypot(tx - x0, tz - z0); out.room = B.room; out.fleetHd = B.fleetHd;
  return out; }
