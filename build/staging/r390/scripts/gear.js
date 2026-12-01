/* ── THE BOWSPRIT, THE JIB-BOOM AND THEIR RIGGING, FROM THE TABLES (hull.spritGear, round 390, the 74) ───────────
   Steel's Mastmaking (1794) gives the bowsprit's and the jib-boom's length and diameter, their taper, the bed, the cap,
   the bees and the saddles. The Table of Rigging (1806) gives the ropes. Distances s are metres outboard of the stem's head
   along the bowsprit's axis; n is square to it, upwards. */
function spritOf(S, H) {
  const T = S.spritGear, W = stemSweep(S); if (!T || !W) return null;
  const IN = 0.0254, D = T.bowspritDiaIn * IN, total = T.bowspritFt * 0.3048, bed = 0.3 * total + 6 * IN, len = total - bed, steeve = Math.asin(S.bowspritStiveIn / 36);
  const taper = (P, k) => { const j = Math.max(0, Math.min(P.length - 1.000001, k * (P.length - 1))), i = Math.floor(j); return P[i] + (P[i + 1] - P[i]) * (j - i); };
  const R = s => D / 2 * (s < 0 ? 1 + (6 / 7 - 1) * Math.min(1, -s / bed) : taper([1, 60 / 61, 11 / 12, 4 / 5, 5 / 9], s / len));
  const x0 = W.X0, y0 = W.yHead + D / 2 / Math.cos(steeve), e = [-Math.cos(steeve), Math.sin(steeve)], n = [Math.sin(steeve), Math.cos(steeve)];
  const at = (s, up, z) => new THREE.Vector3(x0 + e[0] * s + n[0] * (up || 0), y0 + e[1] * s + n[1] * (up || 0), z || 0);
  /* the cap, plumb: its thickness, the hole, 2/7 of the bowsprit's diameter, and the tenon, 7/8 of what is left, up and down */
  const d = T.jibBoomDiaIn * IN, capB = 2 * d + T.jackstaffIn * IN / 2, capT = capB * 4 / 9, capL = 5 * d, hole = d + 0.75 * IN, tenon = R(len) * 2 * 7 / 8;
  const gapC = hole / 2 + D * 2 / 7 + tenon / 2, off = gapC * Math.cos(steeve), capTop = capT + hole + D * 2 / 7 + tenon / 2;
  const jl = T.jibBoomFt * 0.3048, s0 = len - jl / 3, s1 = s0 + jl;
  const rj = s => d / 2 * (s <= len ? 1 : taper([1, 40 / 41, 11 / 12, 5 / 6, 2 / 3], (s - len) / (s1 - len)));
  return { T, D, total, bed, len, steeve, x0, y0, e, n, R, at, d, capB, capT, capL, capTop, off, s0, s1, rj, overBoom: s => (s > s0 ? off + rj(s) : R(s)) };
}
/* a spar of round section along the bowsprit's line: rows of [s, offset up, radius], capped */
function sparGeometry(G, rows, sides) {
  const N = sides || 18, pos = [], idx = [], pt = (r, a) => G.at(r[0], r[1] + Math.cos(a) * r[2], Math.sin(a) * r[2]);
  for (const r of rows) for (let j = 0; j < N; j++) { const p = pt(r, j / N * Math.PI * 2); pos.push(p.x, p.y, p.z); }
  for (let k = 0; k + 1 < rows.length; k++) for (let j = 0; j < N; j++) { const a = k * N + j, b = k * N + (j + 1) % N; idx.push(a, a + N, b, b, a + N, b + N); }
  const b0 = pos.length / 3; for (const k of [0, rows.length - 1]) { const p = G.at(rows[k][0], rows[k][1]); pos.push(p.x, p.y, p.z); }
  const L = (rows.length - 1) * N; for (let j = 0; j < N; j++) { idx.push(b0, j, (j + 1) % N); idx.push(b0 + 1, L + (j + 1) % N, L + j); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function buildSpritGear(S, H, group, mats, G) {
  const { T, at, R } = G, V = (x, y, z) => new THREE.Vector3(x, y, z || 0), IN = 0.0254, rope = mats.ropeSolid || mats.spar, wood = mats.woodDark, LY = headLayout(S, H);
  const rOf = c => c * IN / (2 * Math.PI);
  const put = (geo, mat, key, name, what, data) => { const m = new THREE.Mesh(geo, mat); if (data) m.userData.spritPart = data; group.add(tag(m, key, name, what)); return m; };
  const line = (segs, r, name, what, data) => { const m = ropeMesh(segs, r, rope); if (data) m.userData.spritPart = data; group.add(tag(m, 'stay', name, what)); };
  const fit = new THREE.Group(), heart = (p, r, kind) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * 0.55, 16), kind === 'bolt' ? mats.iron : wood); m.rotation.x = Math.PI / 2; m.position.copy(p); m.userData.spritFit = kind; fit.add(m); };
  const ring = (s, rr) => { const m = new THREE.Mesh(new THREE.TorusGeometry(R(s) + rr, rr, 8, 24), rope); m.quaternion.setFromUnitVectors(V(0, 0, 1), V(G.e[0], G.e[1])); m.position.copy(at(s)); m.userData.spritFit = 'collar'; fit.add(m); };
  const rows = (a, b, n, f) => Array.from({ length: n + 1 }, (_, k) => f(a + (b - a) * k / n));
  /* the boom: its heel on a saddle, its middle in the cap's round hole */
  put(sparGeometry(G, rows(G.s0, G.s1, 24, s => [s, G.off, G.rj(s)])), wood, 'jibBoom', null, null, { kind: 'jibBoom' });
  { const hT = G.off - G.d / 2, r0 = R(G.s0 + 0.2), b = new THREE.BoxGeometry(G.D / 2, Math.max(0.04, hT - r0 + 0.12), G.d * 1.3), m = put(b, wood, 'jibBoom', 'Saddle of the jib-boom', 'The seat on the bowsprit that the heel of the jib-boom lies on.', { kind: 'saddle' });
    m.rotation.z = -G.steeve; m.position.copy(at(G.s0 + G.D / 4, (hT + r0 - 0.12) / 2)); }
  { const c = at(G.len - G.capT / 2 / Math.cos(G.steeve)), m = put(new THREE.BoxGeometry(G.capT, G.capL, G.capB), wood, 'jibBoom', 'Bowsprit cap', 'The block of elm on the end of the bowsprit. The square hole fits the bowsprit\'s tenon, and the jib-boom runs out through the round one over it.', { kind: 'cap' });
    m.position.set(c.x, c.y + G.capTop - G.capL / 2, 0); }
  for (const sgn of [1, -1]) { const bl = 2.25 * G.D, bw = R(G.len) * 2 * 2 / 3, bt = R(G.len) / 2, sc = G.len - G.capT - bl / 2, g = new THREE.BoxGeometry(bl, bt, bw), m = put(g, wood, 'jibBoom', 'Bee', 'A plank of elm on each side of the bowsprit\'s end, with holes for the fore topmast stays.', { kind: 'bee', sgn });
    m.rotation.order = 'ZXY'; m.rotation.z = -G.steeve; m.rotation.x = -sgn * Math.atan(0.25); m.position.copy(at(sc, R(sc) * 0.72, sgn * (R(sc) * 0.72 + bw / 2))); }
  /* the spritsail yard, slung under the bowsprit a fifth of its length within the outer end */
  const yr = T.spritsailYardDiaIn * IN / 2, yh = T.spritsailYardFt * 0.3048 / 2, ys = G.len - G.total / 5, yc = at(ys, -(R(ys) + yr + 0.06));
  { const P = [1, 30 / 31, 7 / 8, 7 / 10, 3 / 7], pts = []; for (let k = -16; k <= 16; k++) { const t = Math.abs(k) / 16 * 4, i = Math.min(3, Math.floor(t)); pts.push(new THREE.Vector2(yr * (P[i] + (P[i + 1] - P[i]) * (t - i)), yh * k / 16)); }
    const m = put(new THREE.LatheGeometry([new THREE.Vector2(0.001, -yh), ...pts, new THREE.Vector2(0.001, yh)], 14), wood, 'spritYard', null, null, { kind: 'spritsailYard' }); m.rotation.x = Math.PI / 2; m.position.copy(yc); }
  ring(ys, rOf(T.slingsIn));
  for (const sgn of [1, -1]) { const q = V(yc.x, yc.y + yr * 3 / 7, sgn * yh * 0.97); line([[at(G.len - G.capT - 0.1, 0, sgn * R(G.len)), q]], rOf(T.liftIn), 'Spritsail yard lift', 'It holds the end of the spritsail yard up, from the bowsprit\'s cap.', { kind: 'lift', sgn });
    line([[at(G.len - 1.6, 0, sgn * R(G.len - 1.6)), V(yc.x, yc.y + yr * 0.9, sgn * yh * 0.3)]], rOf(T.standingLiftIn), 'Spritsail yard standing lift', 'It holds the spritsail yard up nearer the middle, from a strap round the bowsprit.', { kind: 'standingLift', sgn }); }
  /* hearts, two on the line from a to b, with their lanyard; the rope itself starts abaft the second */
  const rh = T.heartIn * IN / 2, setUp = (a, b, off) => { const d = b.clone().sub(a).normalize(), h0 = a.clone().addScaledVector(d, off + rh), h1 = h0.clone().addScaledVector(d, 2 * rh + 0.35); heart(h0, rh, 'heart'); heart(h1, rh, 'heart');
    const ly = ropeMesh([-0.4, 0, 0.4].map(k => [h0.clone().add(V(0, 0, k * rh)), h1.clone().add(V(0, 0, k * rh))]), rOf(T.laniardIn), rope); ly.userData.spritFit = 'laniard'; fit.add(ly); return h1.clone().addScaledVector(d, rh * 0.7); };
  T.bobstayF.forEach((f, k) => { const s = f * G.len, [dh, hh] = T.bobstayHoleFt[k], hole = V(LY.X(dh), LY.Y(hh)), a = at(s, -(R(s) + 0.02)), kw = kneeHalfAt(LY, dh) + rOf(T.bobstayIn);
    ring(s, rOf(T.collarBobIn)); const e = setUp(a, hole, 0.04), r = rOf(T.bobstayIn);
    line([-1, 1].map(sg => [V(e.x, e.y, sg * rh * 0.75), V(hole.x, hole.y, sg * kw)]), r, 'Bobstay', 'It runs from a hole in the knee of the head up to a heart under the bowsprit, and holds the spar down against the pull of the fore stays. It is double, like the link of a chain.', { kind: 'bobstay', k, f }); });
  T.shroudF.forEach((f, k) => { for (const sgn of [1, -1]) { const s = f * G.len, B = T.shroudBoltM[k], p = surfacePoint(S, H, B[0], vAtY(S, H, B[0], B[1])), bolt = V(p[0], p[1], sgn * (Math.abs(p[2]) + T.shroudBoltOutM)), a = at(s, 0, sgn * (R(s) + 0.02));
    ring(s, rOf(T.collarShroudIn)); heart(bolt, 0.05, 'bolt'); const e = setUp(a, bolt, 0.03);
    line([[e, bolt]], rOf(T.shroudIn), 'Bowsprit shroud', 'It runs from a collar round the bowsprit to an eye-bolt in the bow, and holds the spar sideways.', { kind: 'shroud', k, sgn, f }); } });
  /* the guys of the jib-boom, through a thimble on each quarter of the spritsail yard, to the side near the cathead */
  const tip = at(G.s1 - 1.5 * G.d - 0.1, G.off), mz = T.martingaleM, mx = at(G.len).x - 0.06, my = at(G.len).y + G.capTop - G.capL + 0.25;
  for (const sgn of [1, -1]) { const q = V(yc.x, yc.y + yr + 0.05, sgn * yh * T.guyQuarter), B = T.guyBoltU, sp = surfacePoint(S, H, B[0], vAtY(S, H, B[0], B[1])), bolt = V(sp[0], sp[1], sgn * (Math.abs(sp[2]) + 0.05));
    const d = bolt.clone().sub(q), L = d.length(); d.normalize(); const b1 = q.clone().addScaledVector(d, L * 0.45), b2 = bolt.clone().addScaledVector(d, -0.3), br = T.guyBlockIn * IN / 2;
    heart(b1, br, 'block'); heart(b2, br, 'block'); heart(bolt, 0.05, 'bolt'); heart(q, 0.07, 'thimble');
    line([[V(tip.x, tip.y, sgn * G.rj(G.s1 - 0.5)), q], [q, b1]], rOf(T.guyIn), 'Jib-boom guy', 'It holds the jib-boom sideways. It leads through a thimble on the spritsail yard, which spreads it.', { kind: 'guy', sgn });
    line([-1, 1].map(k => [b1.clone().add(V(0, k * br * 0.5)), b2.clone().add(V(0, k * br * 0.5))]), rOf(T.guyFallIn), 'Jib-boom guy fall', 'The tackle that sets the guy taut.', { kind: 'guyFall', sgn }); }
  /* the martingale: an ash bar down from the fore side of the cap, and the stay through a score in its end */
  { const g = new THREE.CylinderGeometry(0.075, 0.05, mz, 10), m = put(g, wood, 'jibBoom', 'Martingale', 'A bar of ash that stands down from the fore side of the bowsprit\'s cap. The martingale stay leads over its lower end, so that it pulls the jib-boom down.', { kind: 'martingale' });
    m.position.set(mx - G.capT * 0.5, my - mz / 2, 0); const low = V(mx - G.capT * 0.5, my - mz + 0.08), dE = T.martingaleEndFt, e = V(LY.X(dE), LY.Y(LY.mainTop(dE)) + 0.03, -(LY.mainZ(dE) - 0.10)), dr = e.clone().sub(low).normalize(), b = e.clone().addScaledVector(dr, -1.3);
    heart(b, 0.13, 'block'); heart(e, 0.05, 'bolt');
    line([[V(tip.x, tip.y - G.rj(G.s1 - 0.5) / Math.cos(G.steeve)), low], [low, b]], rOf(T.martingaleIn), 'Martingale stay', 'It runs from the end of the jib-boom over the end of the martingale to the head, and holds the boom down.', { kind: 'martingaleStay' });
    const fl = ropeMesh([-1, 1].map(k => [b.clone().add(V(0, k * 0.06)), e.clone().add(V(0, k * 0.02))]), rOf(T.guyFallIn), rope); fl.userData.spritFit = 'fall'; fit.add(fl); }
  group.add(tag(fit, 'stayFit', 'Setting up of the bowsprit\'s rigging'));
}
/* half the knee's siding at a station d, feet before the stem: it tapers from the stem to the fore part */
function kneeHalfAt(LY, d) { const a = LY.f(LY.T.kneeSidedFt[0]), b = LY.f(LY.T.kneeSidedFt[1]), k = Math.max(0, Math.min(1, d / LY.dKnee)); return (a + (b - a) * k) * LY.FT / 2; }
