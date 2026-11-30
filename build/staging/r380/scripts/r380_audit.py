import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a[:90]); s = s.replace(a, b)
rep("return SHIPS_HULL.hullSurface(H).islandDeck((a + b) / 2);", "{ const Ht = SHIPS_HULL.hullSurface(H); return (Ht.topDeck || Ht.islandDeck)((a + b) / 2); }   // r380: the deck walked on")
rep("const isD = H.islands ? SHIPS_HULL.hullSurface(H).islandDeck(m.at) : null;", "const isD = H.islands ? (h => (h.topDeck || h.islandDeck)(m.at))(SHIPS_HULL.hullSurface(H)) : null;")
rep("    /* ── A-WALE-READ (round 337, the fluyt)", """    /* ── A-ROUNDHOUSE (round 380, the 74): A RECORDED ROUNDHOUSE IS BUILT ON ITS TABLE. On every island that records a
       poop: (1) a deck mesh tagged poopDeck exists, its fore end lengthM forward of the island's after end within 0.1 m;
       (2) its vertices on the middle line stand within 0.03 m of the island's deck plus overDeckM plus the round-up, and
       its edge vertices within 0.03 m of the deck without it, the record's figures read here and not the builder's;
       (3) the top of the side stands 0 to 0.3 m over the roundhouse's deck at its fore end (Steel: the line of the top
       touches the deck at the side there, with the planksheer over it); (4) a front bulkhead (poopFront) closes the fore
       end from the island's deck up to within 0.3 m of the roundhouse's. (5) With sheerTable.driftsFt, the top at the
       fore end and at the after perpendicular must be the drift rail, the fife rail, the planksheer's height and its
       thickness over Steel's sheer rail, within 0.06 m, the rail drawn as the circle through its three heights. */
    for (const isl of ((H.islands && H.islands.list) || [])) if (isl.poop) {
      const P = isl.poop, Hp = SHIPS_HULL.hullSurface(H), xA = u => (u - 0.5) * H.lwl + Hp.rake(u);
      let dk = null, fr = null; g.updateMatrixWorld(true);
      g.traverse(o => { if (o.userData.poopDeck) dk = o; if (o.userData.poopFront) fr = o; });
      if (!dk) { say(v.id, 'a recorded roundhouse not built', P.name); continue; }
      const invR = new THREE.Matrix4().copy(g.matrixWorld).invert(), q = new THREE.Vector3(), pts = [];
      const a = dk.geometry.attributes.position, M = new THREE.Matrix4().multiplyMatrices(invR, dk.matrixWorld);
      for (let i = 0; i < a.count; i++) pts.push(q.fromBufferAttribute(a, i).applyMatrix4(M).clone());
      const xF = Math.min(...pts.map(t => t.x)), xE = xA(isl.u[1]);
      if (Math.abs(xE - xF - P.lengthM) > 0.1) say(v.id, 'a roundhouse off its length', `${P.name}: ${(xE - xF).toFixed(2)} m, the record ${P.lengthM}`);
      const uAtX = x => { let m0 = isl.u[0], m1 = isl.u[1]; for (let k = 0; k < 40; k++) { const m = (m0 + m1) / 2; if (xA(m) < x) m0 = m; else m1 = m; } return (m0 + m1) / 2; };
      const uF = uAtX(xE - P.lengthM), want = u => { const t = (u - uF) / (isl.u[1] - uF); return Hp.islandDeck(u) + P.overDeckM[0] + (P.overDeckM[1] - P.overDeckM[0]) * t; };
      const col = new Map(); for (const t of pts) { const k = t.x.toFixed(3); if (!col.has(k)) col.set(k, []); col.get(k).push(t); }
      let worst = 0, at = null;
      for (const c of col.values()) { const u = uAtX(c[0].x); if (u > 0.98) continue;
        const hw = Math.max(...c.map(t => Math.abs(t.z)));
        for (const t of c) { const e = Math.abs(t.y - want(u) - (P.roundUpM || 0) * (1 - (t.z / hw) * (t.z / hw))); if (e > worst) { worst = e; at = u; } } }
      if (worst > 0.03) say(v.id, 'a roundhouse deck off its recorded height', `${P.name}: ${worst.toFixed(3)} m off at u ${at.toFixed(3)}`);
      const over = Hp.islandTop(uF + 0.001) - want(uF + 0.001);
      if (!(over >= 0 && over <= 0.3)) say(v.id, "a roundhouse's side off its deck", `${P.name}: the top of the side stands ${over.toFixed(2)} m over its deck at the fore end`);
      if (!fr) say(v.id, 'a roundhouse open at its fore end', `${P.name}: no front bulkhead`);
      else { const bb = new THREE.Box3().setFromObject(fr).applyMatrix4(invR), uB = uAtX(bb.min.x);
        if (bb.min.y > Hp.islandDeck(uB) + 0.02 || bb.max.y < want(uB) - 0.1 + (P.roundUpM || 0) - 0.3) say(v.id, 'a roundhouse front that does not close', `${P.name}: y ${bb.min.y.toFixed(2)}..${bb.max.y.toFixed(2)}`); }
      const T = H.sheerTable, D = T && T.driftsFt, R = T && T.sheerRailOverRabbetFt, SP2 = SHIPS_HULL.steelPerpendiculars(H, Hp);
      if (D && R && T.waterlineOverRabbetFt && SP2 && SP2.lpp > 0) {
        const F = z => z[0] + z[1] / 12, xm = F(T.deadFlatAbaftFpFt), xb = SP2.lpp / 0.3048, ya = F(R.afore), ym = F(R.midships), yb = F(R.abaft);
        const k2 = ((yb - ya) / xb - (ym - ya) / xm) / (xb - xm), k1 = (ym - ya) / xm - k2 * xm;         // the flat circle, as its parabola
        const top = x => { const f = (x - SP2.fp) / 0.3048; return (ya + k1 * f + k2 * f * f + F(D.driftRailAft) + F(D.fifeRailAft) + F(D.planksheerAft) + F(D.planksheerThick) - F(T.waterlineOverRabbetFt)) * 0.3048; };
        for (const x of [xE - P.lengthM + 0.02, SP2.ap]) { const u = uAtX(x), got = Hp.islandTop(u);
          if (Math.abs(got - top(x)) > 0.06) say(v.id, "a roundhouse's side off Steel's drifts", `${P.name}: at x ${x.toFixed(2)} the top stands ${got.toFixed(2)} m over the water, the rails and drifts put it at ${top(x).toFixed(2)}`); }
      }
    }
    /* ── A-BOOM-CLEAR (round 380): A BOOM SWINGS OVER THE DECKS BUILT ABOVE ITS MAST'S FOOT AND OVER THE STERN. From r343
       the 74's spanker boom lay under her quarterdeck barricade's top and came out through her stern, between the lights.
       TEST, on every hull with islands: every vertex of a boom (userData.gaffBoom) inside the hull's length and inside an
       island stands over the deck walked on there by at least 0.6 m, and every one within 0.25 m of the stern's end
       stands over the side's top there. */
    if (H.islands) {
      const Hb = SHIPS_HULL.hullSurface(H), xB = u => (u - 0.5) * H.lwl + Hb.rake(u), top = Hb.topDeck || Hb.islandDeck;
      g.updateMatrixWorld(true); const invB = new THREE.Matrix4().copy(g.matrixWorld).invert(), q = new THREE.Vector3(), Mb = new THREE.Matrix4();
      g.traverse(o => { if (!o.isMesh || !o.userData.gaffBoom) return;
        const a = o.geometry.attributes.position; Mb.multiplyMatrices(invB, o.matrixWorld);
        let low = Infinity, at = null, thr = Infinity; const e = o.userData.gaffBoom, A = e.foot, B2 = e.clew;
        for (let k = 0; k <= 60; k++) { const x = A[0] + (B2[0] - A[0]) * k / 60, y = A[1] + (B2[1] - A[1]) * k / 60 - H.beam * 0.016;
          if (x > xB(1)) continue; let m0 = 0, m1 = 1; for (let j = 0; j < 40; j++) { const m = (m0 + m1) / 2; if (xB(m) < x) m0 = m; else m1 = m; }
          const d = top((m0 + m1) / 2); if (d !== null && y - d < low) { low = y - d; at = (m0 + m1) / 2; } }
        if (Hb.islandTop(1) !== null && B2[0] > xB(1)) { const y = A[1] + (B2[1] - A[1]) * (xB(1) - A[0]) / (B2[0] - A[0]) - H.beam * 0.016; thr = y - Hb.islandTop(1); }
        if (low < 0.6) say(v.id, 'a boom under the deck it swings over', `its underside stands ${low.toFixed(2)} m over the deck at u ${at.toFixed(3)}`);
        if (thr < 0) say(v.id, 'a boom through the stern', `its underside stands ${(-thr).toFixed(2)} m under the top of the side at the stern`); });
    }
    /* ── A-POST-UNDER-LIGHTS (round 380): THE STERNPOST'S HEAD STANDS UNDER THE STERN LIGHTS. The class post ran to the
       sheer, so its head came out through the middle light of the lowest tier on every hull that has one. TEST, from the
       BUILT scene: no Sternpost vertex stands higher than the lowest stern-light frame's foot. */
    if (H.sternLights) {
      g.updateMatrixWorld(true); let lo = Infinity, hi = -Infinity;
      g.traverse(o => { if (!o.isMesh) return; const pt = tagOf(o); if (!pt) return; const bb = new THREE.Box3().setFromObject(o);
        if (pt.key === 'sternlight') lo = Math.min(lo, bb.min.y); if (pt.name === 'Sternpost') hi = Math.max(hi, bb.max.y); });
      if (hi > lo) say(v.id, 'a sternpost through the stern lights', `its head stands at y ${hi.toFixed(2)}, the lowest lights' foot at ${lo.toFixed(2)}`);
    }

    /* ── A-WALE-READ (round 337, the fluyt)""")
rep("        if (Math.abs(rd.balconyDeckY - rd.modelDeckY) > 0.15)", """        if (H.quarterGallery.registerOn === 'waterline') {   // r380: the taffrail's top is the record's height over Steel's waterline
          const W = H.sheerTable && H.sheerTable.waterlineOverRabbetFt, F = z => z[0] + z[1] / 12;
          let top = -Infinity; g.traverse(o => { if (o.userData.taffrailBoard) top = Math.max(top, new THREE.Box3().setFromObject(o).applyMatrix4(invG).max.y); });
          const wantT = W ? (F(H.quarterGallery.heightsFt.taffrailTop) - F(W)) * 0.3048 : NaN;
          if (!(Math.abs(top - wantT) <= 0.03)) say(v.id, "a taffrail off Steel's height", `its board's top stands at ${top.toFixed(2)} m, the record at ${wantT.toFixed(2)}`);
        }
        if (Math.abs(rd.balconyDeckY - rd.modelDeckY) > 0.15)""")
open(p, 'w', encoding='utf-8').write(s); print('audit ok')
