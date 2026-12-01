# the second part: the side over the sheer, the stern's tuck, the bow's stations
import re
def apply(s,rep):
    B='/Users/augustgweon/Ships/build/staging/r388/scripts/'
    rep("""  return us;
}


/* ── THE BACKBONE""","""  return us;
}
/* r388: the half-breadth of the side at height y on station u where y is over the sheer. A table of bodies gives it: the
   top timbers go on leaning in over the top-timber line. A hull without one stands plumb over its sheer, as before. */
function sideOver(S, H, u, y) {
  const uc = Math.max(0, Math.min(1, u)), z = Math.abs(surfacePoint(S, H, uc, 1.0)[2]);
  const BT = bodyTable(S);
  if (!BT || y <= H.sheer(uc)) return z;
  return z + BT.half(uc, y) - BT.half(uc, H.sheer(uc));
}


/* ── THE BACKBONE""")
    # wales run to the stem and on the skin's own stations
    rep("""  const NU = 120;
  const vLo = u => vAt ?""","""  const US = S.bodies ? hullStations(S, 420).filter(u => u >= 0.0006 && u <= 0.997) : null;   // r388: the skin's own stations, to the stem and the post
  const NU = US ? US.length - 1 : 120;
  const vLo = u => vAt ?""")
    rep("      const u = 0.012 + (i / NU) * 0.976;\n      const vh = vHi(u)","      const u = US ? US[i] : 0.012 + (i / NU) * 0.976;\n      const vh = vHi(u)")
    # islands
    rep("""    if (y >= H.sheer(uc)) return [xAt(uc), halfAt(uc)];
    let a = 0, b = 1;
    for (let i = 0; i < 24; i++)""","""    if (y >= H.sheer(uc)) return [xAt(uc), sideOver(S, H, uc, y)];
    let a = 0, b = 1;
    for (let i = 0; i < 24; i++)""")
    rep("hw = halfAt(uB) - 0.02, plankW","hw = sideOver(S, H, uB, yD(uB, 0)) - 0.02, plankW")
    rep("hh = halfAt(uP) - 0.03, za","hh = sideOver(S, H, uP, H.poopDeck(uP + 1e-5)) - 0.03, za")
    rep("nS = 10, hr = halfAt(uP) - 0.12","nS = 10, hr = sideOver(S, H, uP, H.poopDeck(uP + 1e-5)) - 0.12")
    rep("""    const N = Math.max(10, Math.round((u1 - u0) * L / 1.6));
    /* station k of N""","""    const BS = S.bodies ? hullStations(S, 420).filter(u => u > u0 && u < u1) : null;   // r388: the skin's own stations, so the wall's foot lies on its edge
    if (BS) { BS.unshift(u0); BS.push(u1); }
    const N = BS ? BS.length - 1 : Math.max(10, Math.round((u1 - u0) * L / 1.6));
    /* station k of N""")
    rep("""    const stU = k => {
      const t = k / N;""","""    const stU = k => {
      if (BS) return BS[k];
      const t = k / N;""")
    rep("      wall.push(p.x, H.sheer(p.u) - 0.02, p.z, p.x, p.hi, p.z);\n","      wall.push(p.x, H.sheer(p.u) - 0.02, p.z, p.x, p.hi, Math.sign(p.z) * sideOver(S, H, p.u, p.hi));\n")
    # the cap
    rep("run.push({ x: (u - 0.5) * L + H.rake(u), y: railAtU(u), hb: railHalfAtU(u) });","run.push({ x: (u - 0.5) * L + H.rake(u), y: railAtU(u), hb: sideOver(S, H, u, railAtU(u)) });")
    rep("      for (let i = 0; i <= NU; i++) Ucap.push(0.035 + (i / NU) * 0.93);\n","      for (let i = 0; i <= NU; i++) Ucap.push(0.035 + (i / NU) * 0.93);\n      if (S.bodies) for (const u of hullStations(S, 420)) if (u > 0.0004 && u < 0.035) Ucap.push(u);   // r388: round the bow to the stem\n")
    # bulwark furniture over the sheer
    rep("""  const skinAt = (u, y) => { const fb = H.sheer(u);
""","""  const skinAt = (u, y) => { const fb = H.sheer(u);
    if (S.bodies && y > fb) { const p = surfacePoint(S, H, u, 1); return [p[0], y, sideOver(S, H, u, y)]; }   // r388
""")
    rep("    if (y >= H.sheer(uc)) return Math.abs(surfacePoint(S, H, uc, 1.0)[2]);\n    let a = 0, b = 1;","    if (y >= H.sheer(uc)) return sideOver(S, H, uc, y);\n    let a = 0, b = 1;")
    rep("return t !== null && y <= t ? Math.abs(surfacePoint(S, H, u1, 1)[2]) : 0; }","return t !== null && y <= t ? sideOver(S, H, u1, y) : 0; }")
    rep("sgn * (Math.abs(p[2]) - f.rBill - 0.04)), under: 'gunwale'","sgn * (sideOver(S, H, u, top) - f.rBill - 0.04)), under: 'gunwale'")
    rep("if (y >= H.sheer(u)) { const p = surfacePoint(S, H, u, 1.0); return [p[0], Math.abs(p[2])]; }","if (y >= H.sheer(u)) { const p = surfacePoint(S, H, u, 1.0); return [p[0], sideOver(S, H, u, y)]; }")
    rep("const halfT = halfAt(fb) * 0.97, yC = QG.taffrailY","const halfT = sideOver(S, H, 1, islT) * 0.97, yC = QG.taffrailY")
    # Steel: quarterdeck ports "where there is a vacancy between the dead-eyes"
    rep("""      const u = P.n > 1 ? P.u[0] + (P.u[1] - P.u[0]) * i / (P.n - 1) : P.u[0];
      const sill""","""      let u = P.n > 1 ? P.u[0] + (P.u[1] - P.u[0]) * i / (P.n - 1) : P.u[0];
      if (P.betweenDeadeyes) u = portBetweenDeadeyes(S, H, u, xAt);
      const sill""")
    rep("function buildIslands(S, group, hullMat, mats) {\n","""/* r388: Steel (Book II) places the quarterdeck's ports "where there is a vacancy between the dead-eyes to admit of them". A
   port in a recorded channel's run goes to the middle of the space between two deadeyes nearest its even station. */
function portBetweenDeadeyes(S, H, u, xAt) {
  const x = xAt(u);
  for (const mk of S.masts || []) {
    if (!mk.shrouds || !channelRecordOf(S, mk)) continue;
    const xs = shroudFeet(S, H, mk, true).xs;
    let best = null;
    for (let k = 0; k + 1 < xs.length; k++) { const m = (xs[k] + xs[k + 1]) / 2; if (best === null || Math.abs(m - x) < Math.abs(best - x)) best = m; }
    if (best === null || Math.abs(best - x) > (xs[1] - xs[0]) / 2 + 0.01) continue;
    let a = 0, b = 1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (xAt(m) < best) a = m; else b = m; }
    return (a + b) / 2;
  }
  return u;
}

function buildIslands(S, group, hullMat, mats) {
""")
    rep("landingStrip, islandSide, sideName,","landingStrip, islandSide, sideOver, sideName,")
    # the wale and the capping stand off along the side's own normal, which on a bluff bow points forward
    rep("""  const nrm = (u, v) => {
    const a = surfacePoint""","""  const nrm = (u, v) => {
    if (US) { const e = Math.max(1e-5, Math.min(6e-4, u * 0.2)), p = surfacePoint(S, H, u - e, v), q = surfacePoint(S, H, Math.min(1, u + e), v), c = surfacePoint(S, H, u, v - 0.01), d = surfacePoint(S, H, u, Math.min(1, v + 0.01));
      const A = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), N = A.cross(new THREE.Vector3(d[0] - c[0], d[1] - c[1], d[2] - c[2])).normalize();
      if (N.z < 0) N.negate(); return [N.y, N.z, N.x]; }                       // r388
    const a = surfacePoint""")
    rep("To.push([pt[0], pt[1] + PR.m","To.push([pt[0] + PR.m * (nt[2] || 0), pt[1] + PR.m")
    rep("Bo.push([pb[0], pb[1] + PR.m","Bo.push([pb[0] + PR.m * (nb[2] || 0), pb[1] + PR.m")
    rep("if (u > 0.0004 && u < 0.035) Ucap.push(u);   // r388: round the bow to the stem","if (u < 0.035 || u > 0.965) Ucap.push(u);   // r388: round the bow to the stem, and aft to the stern")
    rep("""          const r = S.capM ? S.capM / 1.6 : B * 0.016;
          pos.push""","""          const r = S.capM ? S.capM / 1.6 : B * 0.016;
          if (S.bodies) {                                                      // r388: the inner edge lies inboard along the side's plan normal
            const at = u => { const c = Math.max(0, Math.min(1, u)); return [(c - 0.5) * L + H.rake(c), sideOver(S, H, c, railAtU(q.u))]; };
            const e = Math.max(1e-5, Math.min(6e-4, q.u * 0.2)), p0 = at(q.u - e), p1 = at(q.u + e), tl = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
            const nx = -(p1[1] - p0[1]) / tl, nz = (p1[0] - p0[0]) / tl, iz = Math.max(0, q.hb - nz * r);
            pos.push(q.x - nx * r, q.y, sgn * iz, q.x - nx * r, q.y + r * 1.6, sgn * iz, q.x + nx * r * 0.3, q.y + r * 1.6, sgn * (q.hb + nz * r * 0.3), q.x + nx * r * 0.3, q.y, sgn * (q.hb + nz * r * 0.3));
            continue;
          }
          pos.push""")
    rep("run.push({ x: (u - 0.5) * L + H.rake(u), y: railAtU(u), hb:","run.push({ u, x: (u - 0.5) * L + H.rake(u), y: railAtU(u), hb:")
