/* ── THE BODY FROM A TABLE OF BODIES (hull.bodies, round 388, the 74) ─────────────────────
   Steel's "Tables for forming the bodies" give a 74 at eighteen timbers: the heights of breadth, of the top-timber line and
   of the topside line over the rabbet, the half-breadths there, and the length to the timber along six diagonals of the body
   plan. Book II draws the sections through those points. Here each timber's section is the monotone cubic through them in
   height, and at every height the timbers are joined by the monotone cubic along the ship. A timber stands at its fraction
   of the length between the perpendiculars, so u carries it and the ends keep the hull's own rakes. Afore the foremost
   timber the side closes on the stem as t^p, with p taken from the slope the last two timbers give, so the bow is as bluff
   as they make it. bodyHalf(u, h): the half-breadth in metres at h feet over the rabbet. Every hull without the field is
   untouched. */
const BODIES = new WeakMap();
function bodyTable(S) {
  const T = S.bodies;
  if (!T) return null;
  if (BODIES.has(T)) return BODIES.get(T);
  const FT = 0.3048, f = v => v[0] + v[1] / 12, lpp = f(T.lppFt), R = T.upperSweepFt, halfB = f(T.fore.mainHalfFt[0]), NH = 240, HM = 56;
  const secs = [];
  for (const [B, aft] of [[T.fore, 0], [T.aft, 1]]) for (let i = 0; i < B.timbers.length; i++) {
    const raw = [[0, 0.75]];
    B.diagonal.forEach((D, k) => {
      const L = B.diagonalsFt[k][i]; if (!L) return;
      const hu = f(D.up), dx = D.base ? f(D.base) : halfB, dy = D.base ? -hu : f(D.side) - hu, n = Math.hypot(dx, dy);
      raw.push([hu + dy * f(L) / n, dx * f(L) / n]);
    });
    const M = f(B.mainHalfFt[i]), t = f(B.topTimberHalfFt[i]), ub = f(B.upperBreadthFt[i]), tt = f(B.topTimberFt[i]);
    const ts = B.topsideFt[i] ? f(B.topsideFt[i]) : tt + 3, th = f(B.topsideHalfFt[i]);
    raw.push([f(B.lowerBreadthFt[i]), M], [ub, M]);
    if (M - t > 1.5) raw.push([ub + 5, M - (R - Math.sqrt(R * R - 25))]);
    raw.push([tt, t], [ts, th]);
    const pts = raw.map(([u, r]) => ({ u, r })).sort((a, b) => a.u - b.u).filter((p, k, a) => !k || p.u - a[k - 1].u > 0.05);
    const p = pchip(pts), m = (th - t) / (ts - tt), hs = [];
    for (let k = 0; k <= NH; k++) { const h = HM * k / NH; hs.push(h > ts ? th + m * (h - ts) : p(h)); }
    secs.push({ name: B.timbers[i], u: aft ? 1 - f(B.stationFt[i]) / lpp : f(B.stationFt[i]) / lpp, hs, pts, top: ts });
  }
  secs.sort((a, b) => a.u - b.u);
  const n = secs.length, WING = f(T.aft.lowerBreadthFt[T.aft.timbers.length - 1]) + 0.75, X = secs.map(s => s.u), du = X.slice(1).map((x, i) => x - X[i]);
  const rows = [];                                        // per height: the values and the monotone slopes at the timbers
  for (let k = 0; k <= NH; k++) {
    const y = secs.map(s => s.hs[k]), d = du.map((w, i) => (y[i + 1] - y[i]) / w), m = [d[0]];
    for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (2 * du[i] + du[i - 1] + du[i] + 2 * du[i - 1]) / ((2 * du[i] + du[i - 1]) / d[i - 1] + (du[i] + 2 * du[i - 1]) / d[i]));
    m.push(d[n - 2]);
    rows.push({ y, m, p: Math.max(0.22, Math.min(1, d[0] * X[0] / Math.max(0.2, y[0]))) });
  }
  const at = (k, u) => {
    const { y, m, p } = rows[k];
    if (u <= X[0]) return y[0] * Math.pow(Math.max(0, u) / X[0], p);
    if (u >= X[n - 1]) {                                  // over the wing transom the side runs on; under it it closes on the post, which the transoms round in
      const t = Math.min(1, (u - X[n - 1]) / (1 - X[n - 1])), h = HM * k / NH, on = Math.max(0.4, y[n - 1] + m[n - 1] * (u - X[n - 1]));
      const tuck = Math.sqrt(Math.max(0, Math.min(1, (h - (WING - 8)) / 8))), end = 0.4 + (Math.max(0.4, y[n - 1] + m[n - 1] * (1 - X[n - 1])) - 0.4) * tuck;
      return on + (end - Math.max(0.4, y[n - 1] + m[n - 1] * (1 - X[n - 1]))) * t * t;
    }
    let i = 0; while (u > X[i + 1]) i++;
    const t = (u - X[i]) / du[i], t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * du[i] * m[i] + (-2 * t3 + 3 * t2) * y[i + 1] + (t3 - t2) * du[i] * m[i + 1];
  };
  const half = (u, h) => {
    const q = Math.max(0, Math.min(NH - 1e-6, h / HM * NH)), k = Math.floor(q), w = q - k;
    return FT * ((1 - w) * at(k, u) + w * at(k + 1, u));
  };
  const W = S.sheerTable && S.sheerTable.waterlineOverRabbetFt, wl = W ? f(W) : f(T.fore.topTimberFt[0]) - S.freeboard / FT;
  /* y over the water in metres; under it the heights are spread over the hull's own draught */
  const out = { secs, half: (u, y) => half(u, y >= 0 ? wl + y / FT : wl * (1 + y / S.draught)), wl, foreU: X[0] };
  BODIES.set(T, out);
  return out;
}

