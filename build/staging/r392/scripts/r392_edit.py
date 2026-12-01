import sys
src=open(sys.argv[1],encoding='utf8').read()
def rep(a,b,n=1):
    global src
    assert src.count(a)==n,(src.count(a),a[:100])
    src=src.replace(a,b)
rep("""      /* r391: `staysailOn[k]` names""","""      if (S.staysails && S.staysails.masts[mi] && S.staysails.masts[mi][k]) { buildCutStaysail(S, H, group, mats, mastTops, S.staysails.masts[mi][k], mi, k, { FURLED, FINE }); continue; }
      /* r391: `staysailOn[k]` names""")
rep("        const head = [fx + Math.tan((fm.rake || 0) * Math.PI / 180) * (headY - fbase), headY];","        const head = [fx + Math.tan((fm.rake || 0) * Math.PI / 180) * (headY - fbase), headY];\n        if (S.staysails && S.staysails.head && SG) { const M0 = mastTops.find(q => q.mi === 0); head[1] = M0.tmHead + (jib ? 0.60 : -0.10); head[0] = M0.ax(head[1]); }   // r392: both stays reeve at the fore topmast head")
rep("""        const staySeg = [new THREE.Vector3(tack[0], tack[1], 0),""","""        if (S.staysails && S.staysails.head && S.staysails.head[k] && SG) { buildCutStaysail(S, H, group, mats, mastTops, S.staysails.head[k], 0, k, { FURLED, FINE }, { tack, head, sTack, SG }); continue; }
        const staySeg = [new THREE.Vector3(tack[0], tack[1], 0),""")
rep("""  shroud:   { stage: 5, name: 'Shrouds',""","""  staysailGear: { stage: 5, name: 'Staysail gear',
              what: 'A halyard hoists the sail along its stay, a tack holds its fore corner and a sheet its after corner. The '
                  + 'sheet is drawn on the lee side only.' },
  shroud:   { stage: 5, name: 'Shrouds',""")
rep("""/* ── THE COILS (round 277""","""/* ── STAYSAILS CUT FROM A RECORD (round 392): `hull.staysails` ──────────────────────────
   Steel 1794, The Practice of Sail-making, gives every staysail of a 20-gun ship: the yards in its leech and its
   bunt, the cloths in its foot, the cloths gored on the bunt. `scale` carries them to this ship by the length of
   the mast the sail hoists on. The cloths run parallel to the leech, and the foot is square to it; the stay edge
   follows from the figures, and it lies along the stay. The sail is drawn in its own plane, turned about the stay
   by `leeDeg`, so the belly and the clew are to leeward (port, where the courses' belly is). */
function staysailCut(R, clothIn) {
  const k = R.scale, Y = 0.9144 * k, c = clothIn * 0.0254 * k;
  const tack = [0, -(R.footGoreIn || 0) * R.foot * 0.0254 * k], clew = [R.foot * c, 0], peek = [R.foot * c, R.leechYd * Y];
  const nock = R.buntYd ? [(R.gored || 0) * c, R.buntYd * Y] : tack;
  const d = [peek[0] - nock[0], peek[1] - nock[1]], edge = Math.hypot(d[0], d[1]), cs = d[0] / edge, sn = d[1] / edge;
  const loc = p => { const x = p[0] - nock[0], y = p[1] - nock[1]; return [x * cs + y * sn, -x * sn + y * cs]; };   // x along the stay edge, from the nock
  return { tack: loc(tack), nock: [0, 0], peek: [edge, 0], clew: loc(clew), edge };
}
/* the stays that are the staysails' own, and the standing stays they are bent to: [low end, high end], and the rope's radius */
function staysailStay(S, H, mastTops, R, mi) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z || 0), Q = standingLayout(S, H, mastTops, S.standing).stays, st = n => Q.find(q => q.name === n);
  const own = st(R.on); if (own) return { lo: own.pts[1].clone(), hi: own.pts[0].clone(), rr: own.rr, own: false };
  const m = mastTops.find(q => q.mi === mi), f = mastTops.find(q => q.mi === mi - 1), rr = (R.stayCircM || 0.1) / (2 * Math.PI);
  if (R.stay === 'middle') {
    /* from a grommet on the fore topmast, half way between the topmast stay and the topgallant stay, to the topmast head */
    const y = (st('Main topmast stay').pts[1].y + st('Main topgallant stay').pts[1].y) / 2, hy = st('Main topmast stay').pts[0].y - 0.02;
    return { lo: V(f.ax(y) + f.rAt(y) + rr, y), hi: V(m.ax(hy), hy, m.rAt(hy) + rr + 0.05), rr, own: true, ring: { p: V(f.ax(y), y), r: f.rAt(y) } };
  }
  /* the topgallant staysail's: spliced into the topgallant stay six feet below the rigging; a thimble at the fore crosstrees */
  const T = st('Main topgallant stay'), d = T.pts[1].clone().sub(T.pts[0]).normalize(), y = f.tmHead - 0.95;
  return { lo: V(f.ax(y) + f.rAt(y) + rr + 0.05, y), hi: T.pts[0].clone().addScaledVector(d, 6 * 0.3048), rr, own: true, ring: { p: V(f.ax(y), y), r: f.rAt(y) } };
}
function buildCutStaysail(S, H, group, mats, mastTops, R, mi, k, { FURLED, FINE }, HD) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z || 0), ropeMat = mats.ropeSolid || mats.spar, L = S.lwl, B = S.beam, cut = staysailCut(R, S.staysails.clothIn);
  const ST = HD ? { lo: V(HD.tack[0], HD.tack[1]), hi: V(HD.head[0], HD.head[1]), rr: 0.020 + B * 0.0006, own: true } : staysailStay(S, H, mastTops, R, mi);
  if (ST.own || !FINE) {                                  // the build without fine parts draws no standing rigging
    const m = ropeMesh([[ST.lo, ST.hi]], ST.rr, ropeMat);
    if (m) { m.userData.staysailStay = { name: R.on, mi, pts: [ST.hi.toArray(), ST.lo.toArray()] };
      group.add(tag(m, 'stay', R.on, `The rope the ${R.name[0].toLowerCase() + R.name.slice(1)} is bent to with hanks. The sail is hoisted and hauled down along it.`)); }
    if (ST.ring) { const t = new THREE.Mesh(new THREE.TorusGeometry(ST.ring.r + ST.rr, ST.rr, 8, 20), ropeMat); t.rotation.x = Math.PI / 2; t.position.copy(ST.ring.p); group.add(tag(t, 'stayFit', `Strap of the ${R.on[0].toLowerCase() + R.on.slice(1)}`)); }
  }
  const X = ST.hi.clone().sub(ST.lo), len = X.length(); X.normalize();
  const th = R.leeDeg * Math.PI / 180, Y0 = V(-X.y, X.x, 0).normalize(), Z0 = V(0, 0, 1), Z = new THREE.Vector3(), Y = new THREE.Vector3();
  Y.copy(Y0).multiplyScalar(Math.cos(th)).addScaledVector(Z0, -Math.sin(th)); Z.crossVectors(X, Y).normalize(); Y.crossVectors(Z, X);
  const dn = ST.rr + 0.05, sPeek = HD ? Math.min(len - 0.3, cut.edge + 0.15) : len - R.downM;
  const O = ST.lo.clone().addScaledVector(X, sPeek - cut.edge).addScaledVector(Y0, -dn);
  const M = new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(O), at = p => V(p[0], p[1]).applyMatrix4(M);
  const C3 = { tack: at(cut.tack), nock: at(cut.nock), peek: at(cut.peek), clew: at(cut.clew) };
  const info = { name: R.name, on: R.on, mi, k, head: !!HD, sNock: sPeek - cut.edge, len };
  let o;
  if (FURLED) {
    const area = Math.abs(shoelace([cut.tack, cut.nock, cut.peek, cut.clew]));
    if (HD) { const SG = HD.SG, on = q => { const p = SG.at(q, SG.overBoom(q) + 0.10); return V(p.x, p.y); }; o = makeFurl(on(HD.sTack - (k ? 7.5 : 2.8)), on(HD.sTack - 0.1), area, furlMat(mats), group, {}); }
    else o = makeFurl(ST.lo.clone().addScaledVector(X, Math.max(0.6, len * 0.06)).addScaledVector(Y0, -dn + 0.02), ST.lo.clone().addScaledVector(X, len * 0.30).addScaledVector(Y0, -dn + 0.02), area, furlMat(mats), group, {});
    if (o) o.userData.staysailOn = { mi, k, name: R.on };
    return;
  }
  o = R.buntYd ? makeQuadSail(cut.tack, cut.nock, cut.peek, cut.clew, group, 0.024, ['head'], 0.12) : makeTriSail(cut.tack, cut.peek, cut.clew, group, 0.018, 0.98);
  o.applyMatrix4(M);
  o.userData.part = { ...o.userData.part, name: R.name };
  o.userData.staysailOn = { mi, k, name: R.on, head: !!HD };
  o.userData.staysailCut = info;
  if (!FINE) return;
  /* the gear: a halyard, a tack and the lee sheet */
  const uOf = x => { let a = 0.001, b = 0.999; for (let i = 0; i < 40; i++) { const q = (a + b) / 2; if ((q - 0.5) * L + H.rake(q) < x) a = q; else b = q; } return (a + b) / 2; };
  const gun = (x, s) => { const u = uOf(x), it = H.islandTop(u), y = Math.max(H.sheer(u), it === null ? -1e9 : it) + 0.45; return V(x, y, s * (sideOver(S, H, u, y) - 0.08)); };
  const shroudPt = (m, y, s) => {                          // on the aftermost shroud of a lower mast, or of a topmast
    if (y > m.topY) { const f = (y - m.topY) / (m.tmHead - m.topY), R0 = B * 0.20; return V(m.ax(m.topY) + R0 * 0.62, m.topY, s * R0 * 0.95).lerp(V(m.ax(m.tmHead), m.tmHead, s * m.rAt(m.tmHead)), f); }
    const mk = S.masts[m.mi], x1 = shroudFeet(S, H, mk, true).chan.x1 - 2.2, t = channelTopAt(S, H, x1), C = channelRecordOf(S, mk), foot = V(t.x, t.y, s * (t.z + C.breadthM));
    return V(m.ax(m.topY), m.topY, s * 0.35).lerp(foot, (m.topY - y) / (m.topY - foot.y)); };
  const ends = { halyard: [[C3.peek, ST.hi.clone().addScaledVector(X, -0.7).addScaledVector(Y0, ST.rr + 0.04)]], tack: [], sheet: [] };
  const put = (w, from, s) => !w ? null : w.gunX !== undefined ? gun(w.gunX, s) : w.shroud !== undefined ? shroudPt(mastTops.find(q => q.mi === w.shroud), from.y - (w.below || 1.5), s)
    : w.deckX !== undefined ? (() => { const u = uOf(w.deckX), t = H.topDeck(u); return V(w.deckX, (t === null ? H.deck(u) + deckCamberAt(S, H, u, 0) : t) + 0.02, 0); })() : null;
  if (R.tackTo) for (const s of R.tackTo.deckX !== undefined ? [1] : [1, -1]) { const e = put(R.tackTo, C3.tack, s); if (e) ends.tack.push([C3.tack, e]); }
  if (HD) ends.tack = ends.halyard = [];
  if (R.sheetTo) { const e = put(R.sheetTo, C3.clew, 1); if (e) ends.sheet.push([C3.clew, e]); }
  for (const kind of ['halyard', 'tack', 'sheet']) { if (!ends[kind].length) continue;
    const m = ropeMesh(ends[kind], 0.016, ropeMat); if (!m) continue;
    m.userData.staysailGear = { kind, name: R.name, segs: ends[kind].map(q => q.map(p => p.toArray().map(x => +x.toFixed(3)))) };
    group.add(tag(m, 'staysailGear', `${R.name}: ${kind}`)); }
  const bl = new THREE.SphereGeometry(0.11, 10, 8); bl.scale(1, 1.2, 0.7);
  for (const p of [C3.clew, ...ends.sheet.map(q => q[1]), ...ends.tack.map(q => q[1])]) { const b = new THREE.Mesh(bl, mats.woodDark); b.position.copy(p); group.add(tag(b, 'staysailGear', `${R.name}: block`)); }
}
function shoelace(P) { let a = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a / 2; }

/* ── THE COILS (round 277""")
rep("function makeQuadSail(A, B, C, D, group, belly, held) {","function makeQuadSail(A, B, C, D, group, belly, held, slackK) {   // r392: slackK scales the creases; a sail on a taut stay is nearly flat")
rep("  const HELD = held || ['luff', 'head'];","  const HELD = held || ['luff', 'head'], slack = slackK === undefined ? 1 : slackK;")
rep("corner * chord * 0.014;","corner * chord * 0.014 * slack;")
rep("Math.exp(-su * 14.0) * chord * 0.010;","Math.exp(-su * 14.0) * chord * 0.010 * slack;")
rep("Math.exp(-(1 - sv) * 12.0) * chord * 0.008;","Math.exp(-(1 - sv) * 12.0) * chord * 0.008 * slack;")
rep("Math.exp(-sv * 10.0) * chord * 0.008;","Math.exp(-sv * 10.0) * chord * 0.008 * slack;")
rep("draft * vert * chord * 0.010;","draft * vert * chord * 0.010 * slack;")
open(sys.argv[2],'w',encoding='utf8').write(src)
