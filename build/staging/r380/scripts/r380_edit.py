import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a[:90])
    s = s.replace(a, b)

# 1. the sheer table's level from Steel's waterline
rep("const key = JSON.stringify([T, S.lwl, S.loa, S.freeboard, S.perpendiculars,",
    "const drop = (S.deck && S.deck.belowSheerM) || 0;\n  const key = JSON.stringify([T, S.lwl, S.loa, S.freeboard, drop, S.perpendiculars,")
rep("const lu = T.levelAtU != null ? T.levelAtU : 0.5, off = S.freeboard - yAt(lu);",
    """/* r380: THE LEVEL IS STEEL'S. With waterlineOverRabbetFt recorded, the upper deck at the side stands at the gun deck's
     plank plus the height between decks plus the upper plank, less the upper beams' round-up and the waterline's height
     over the rabbet; the sheer is the record's deck.belowSheerM over it. Without the field the sheer at levelAtU is the
     freeboard, as r378 had it. */
  const W = T.waterlineOverRabbetFt, lu = T.levelAtU != null ? T.levelAtU : 0.5;
  const off = W ? (F(T.betweenDecksFt.midships) + F(T.upperPlankFt) - F(T.upperRoundUpFt) - F(W)) * FT + drop
                : S.freeboard - yAt(lu);""")

# 2. a roundhouse (poop) over the after part of an island
rep("""  const islandTop = u => {
    const isl = islandOf(u);
    if (!isl) return null;
    const t =""", """  /* ── THE ROUNDHOUSE (islands.list[].poop, round 380, the 74) ─────────────────────────
     Steel's Folios XLII and XLIV give a 74 a deck over the after part of her quarterdeck, the roundhouse: its beam 6 ft
     6 in afore and 6 ft 8 in abaft over the quarterdeck's plank, its plank 2 1/2 in, and its length 51 ft 0 in from the
     aftside of the stern timber to the foreside of the foremost beam. isl.poop records them: lengthM forward of the
     island's after end (the station is derived, poopU0), overDeckM [fwd, aft] over the ISLAND's deck, and overSheerM
     [fwd, aft], the top of the side along it. islandDeck stays the quarterdeck's plank, which runs on under the
     roundhouse; topDeck is the deck a crew walks on at u, the roundhouse's where there is one. */
  const poopU0 = isl => {
    const P = isl && isl.poop;
    if (!P) return Infinity;
    const x = u => (u - 0.5) * S.lwl + rake(u), xw = x(isl.u[1]) - P.lengthM;
    let a = isl.u[0], b = isl.u[1];
    for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (x(m) < xw) a = m; else b = m; }
    return (a + b) / 2;
  };
  const poopOf = u => {
    const isl = islandOf(u);
    if (!(isl && isl.poop)) return null;
    const u0 = poopU0(isl);
    return u >= u0 ? { P: isl.poop, u0, t: (u - u0) / Math.max(1e-6, isl.u[1] - u0), isl } : null;
  };
  const poopDeck = u => { const q = poopOf(u); return q ? islandDeck(u) + q.P.overDeckM[0] + (q.P.overDeckM[1] - q.P.overDeckM[0]) * q.t : null; };
  const topDeck = u => { const p = poopDeck(u); return p !== null ? p : islandDeck(u); };
  const islandTop = u => {
    const isl = islandOf(u);
    if (!isl) return null;
    if (isl.poop) { const q = poopOf(u); if (q) return sheer(u) + q.P.overSheerM[0] + (q.P.overSheerM[1] - q.P.overSheerM[0]) * q.t; }
    const t =""")
rep("const islandRailM = u => { const t = islandTop(u); return t === null ? null : t - islandDeck(u); };",
    "const islandRailM = u => { const t = islandTop(u); return t === null ? null : t - topDeck(u); };")
rep("islandTop, islandDeck, islandRailM, islandOf, wellTop,", "islandTop, islandDeck, islandRailM, islandOf, poopU0, poopOf, poopDeck, topDeck, wellTop,")

# 3. what stands on the deck a crew walks on
rep("const dI = FINE && S.islands ? H.islandDeck(uc) : null;", "const dI = FINE && S.islands ? H.topDeck(uc) : null;")
rep("const d = hullSurface(S).islandDeck(u); return d === null ? base : d; })();", "const d = hullSurface(S).topDeck(u); return d === null ? base : d; })();")
rep("const deckAtU = u => { const d = H.islandDeck(u); return d === null ? H.deck(u) : d; };", "const deckAtU = u => { const d = H.topDeck(u); return d === null ? H.deck(u) : d; };")
rep("""    const y = H.islandDeck(uc);
    if (y !== null && (!top || y > top.y)) top = { y, what: 'island deck' };""",
    """    const y = H.topDeck(uc);
    if (y !== null && (!top || y > top.y)) top = { y, what: H.poopOf(uc) ? 'roundhouse deck' : 'island deck' };""")
# the bulwark and its cap step at the roundhouse's fore end
rep("""  for (const isl of ((S.islands && S.islands.list) || [])) for (const ue of isl.u) {
    if (ue <= 0 || ue >= 1) continue;""", """  for (const isl of ((S.islands && S.islands.list) || [])) for (const ue of (isl.poop ? [...isl.u, H.poopU0(isl)] : isl.u)) {
    if (ue <= 0 || ue >= 1) continue;""")
rep("""        const isl = H.islandOf(u);
        if (i && isl !== lastIsl) flush();
        lastIsl = isl;""", """        const isl = (H.poopOf(u) || {}).P || H.islandOf(u);
        if (i && isl !== lastIsl) flush();
        lastIsl = isl;""")
rep("""for (const isl of ((S.islands && S.islands.list) || [])) for (const ue of isl.u)
        if (ue > 0 && ue < 1) Ucap""", """for (const isl of ((S.islands && S.islands.list) || [])) for (const ue of (isl.poop ? [...isl.u, H.poopU0(isl)] : isl.u))
        if (ue > 0 && ue < 1) Ucap""")
rep("const islC = H.islandOf(u);", "const islC = (H.poopOf(u) || {}).P || H.islandOf(u);")

# 4. the wall and the deck
rep("""    for (let k = 0; k <= N; k++) { const u = stU(k); path.push({ u, x: xAt(u), z: halfAt(u) }); }
    path.push({ u: u1, x: xAt(u1), z: -halfAt(u1) });
    for (let k = N; k >= 0; k--) { const u = stU(k); path.push({ u, x: xAt(u), z: -halfAt(u) }); }""",
"""    /* r380: at a roundhouse's fore end the side's top steps up: a pair of stations, one on each side of the step */
    const uP = isl.poop ? H.poopU0(isl) : null, us = [];
    for (let k = 0; k <= N; k++) us.push(stU(k));
    if (uP !== null) { us.push(uP - 1e-5, uP + 1e-5); us.sort((a, b) => a - b); }
    for (const u of us) path.push({ u, x: xAt(u), z: halfAt(u) });
    path.push({ u: u1, x: xAt(u1), z: -halfAt(u1) });
    for (const u of us.slice().reverse()) path.push({ u, x: xAt(u), z: -halfAt(u) });""")
rep("""    group.add(tag(g, 'forecast', isl.name, isl.what));
    const mine""", """    group.add(tag(g, 'forecast', isl.name, isl.what));
    if (isl.poop) buildRoundhouse(isl, uP);
    const mine""")
rep("""  for (const isl of S.islands.list) {
    const u0 = isl.u[0], u1 = isl.u[1], closedFwd = u0 <= 0, closedAft = u1 >= 1;
    const top = u =>""", """  /* ── THE ROUNDHOUSE'S DECK, ITS FRONT AND ITS BREAST RAIL (round 380) ────────────────
     The side is the island's own wall, which steps up at poopU0. What is added is the roundhouse's deck on its record's
     heights, with its beams' round-up (Folio XLIV row Y), the bulkhead that closes its fore end on the quarterdeck, two
     doors in it, and the breast rail along the deck's fore edge. The doors and the rail's stanchions are CLASS. */
  function buildRoundhouse(isl, uP) {
    const P = isl.poop, u1 = isl.u[1], pg = new THREE.Group(), camb = P.roundUpM || 0, NW = 8, NL = Math.max(6, Math.round((u1 - uP) * L / 1.6));
    const wood = new THREE.MeshStandardMaterial({ color: 0x7a5c3a, roughness: 0.78, side: THREE.DoubleSide });
    const dark = new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 0.8 });
    const dp = [], di = [];
    const yD = (u, f) => H.poopDeck(u) + camb * (1 - f * f);       // f: the fraction of the half-breadth off the middle line
    for (let k = 0; k <= NL; k++) {
      const t = k / NL, u = uP + 1e-5 + (u1 - uP - 1e-5) * (1 - (1 - t) * (1 - t)), [x, h] = shellAt(u, H.poopDeck(u));
      for (let j = 0; j <= NW; j++) { const f = -1 + 2 * j / NW; dp.push(x, yD(u, f), f * h); }
    }
    for (let k = 0; k < NL; k++) for (let j = 0; j < NW; j++) { const a = k * (NW + 1) + j, b = a + NW + 1; di.push(a, a + 1, b, a + 1, b + 1, b); }
    const dgeo = new THREE.BufferGeometry();
    dgeo.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3));
    dgeo.setIndex(di); dgeo.computeVertexNormals();
    const dm = new THREE.Mesh(dgeo, deckMat);
    dm.userData.poopDeck = { name: P.name, u0: uP, u1, lengthM: P.lengthM };
    pg.add(dm);
    /* the fore bulkhead: vertical planks from the quarterdeck to the roundhouse deck's underside, 0.5 m abaft the
       foremost beam, so the deck's edge overhangs it as a beam's end does */
    const xF = xAt(uP), hB = (P.plankM || 0.064) + 0.02, SET = 0.5;
    const uB = (() => { let a = uP, b = u1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (xAt(m) < xF + SET) a = m; else b = m; } return (a + b) / 2; })();
    const y0 = H.islandDeck(uB) - 0.01, hw = halfAt(uB) - 0.02, plankW = 0.23, nP = Math.max(8, Math.round(2 * hw / plankW));
    const bp = [], bi = [], bc = [];
    for (let i = 0; i < nP; i++) {
      const za = -hw + 2 * hw * i / nP + 0.006, zb = -hw + 2 * hw * (i + 1) / nP - 0.006, n = bp.length / 3;
      const ya = yD(uB, za / halfAt(uB)) - hB, yb = yD(uB, zb / halfAt(uB)) - hB, w = 0.88 + 0.24 * (((i * 7919) % 13) / 13);
      bp.push(xF + SET, y0, za, xF + SET, y0, zb, xF + SET, yb, zb, xF + SET, ya, za);
      for (let c = 0; c < 4; c++) bc.push(w, w, w);
      bi.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
    bg.setAttribute('color', new THREE.Float32BufferAttribute(bc, 3));
    bg.setIndex(bi); bg.computeVertexNormals();
    const bm = new THREE.Mesh(bg, Object.assign(wood.clone(), { vertexColors: true }));
    bm.userData.poopFront = { x: +(xF + SET).toFixed(3), y0: +y0.toFixed(3), hw: +hw.toFixed(3) };
    pg.add(bm);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.02, yD(uB, 0.6) - hB - y0, 2 * hw), dark);   // behind the seams
    back.position.set(xF + SET + 0.02, (y0 + yD(uB, 0.6) - hB) / 2, 0); pg.add(back);
    /* the breast beam (Folio XLIV rows I-K: sided 1 ft 0 in, deep 10 in), rounding up with the deck */
    const sided = P.breastBeamM ? P.breastBeamM[0] : 0.3, deep = P.breastBeamM ? P.breastBeamM[1] : 0.25;
    for (let j = 0; j < NW; j++) {
      const f0 = -1 + 2 * j / NW, f1 = f0 + 2 / NW, hh = halfAt(uP) - 0.03, za = f0 * hh, zb = f1 * hh;
      const ya = yD(uP + 1e-5, f0) - hB + 0.02 - deep / 2, yb = yD(uP + 1e-5, f1) - hB + 0.02 - deep / 2;
      const bx = new THREE.Mesh(new THREE.BoxGeometry(sided, deep, Math.hypot(zb - za, yb - ya) + 0.01), wood);
      bx.position.set(xF + sided / 2 + 0.01, (ya + yb) / 2, (za + zb) / 2); bx.rotation.x = -Math.atan2(yb - ya, zb - za);
      pg.add(bx);
    }
    for (const sg of [-1, 1]) {                                    // the doors: 0.75 by 1.7 m, CLASS
      const fr = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.82, 0.92), dark), dr = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.70, 0.75), wood);
      fr.position.set(xF + SET - 0.01, y0 + 0.92, sg * hw * 0.42); dr.position.set(xF + SET - 0.02, y0 + 0.87, sg * hw * 0.42);
      pg.add(fr, dr);
    }
    /* the breast rail: Steel's quarterdeck breast rail stands 3 ft 0 in over its deck (Folio XLIV row A) and the
       lower rail 7 in over the coamings; the roundhouse's is taken the same */
    const rH = P.railM || 0.914, nS = 10, hr = halfAt(uP) - 0.12;
    const at = f => [xF + 0.12, yD(uP + 1e-5, f), f * hr];
    for (let i = 0; i <= nS; i++) { const f = -1 + 2 * i / nS, [x, y, z] = at(f);
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.09, rH, 0.09), wood); st.position.set(x, y + rH / 2 - 0.02, z); pg.add(st); }
    for (const [hf, w, t] of [[rH, 0.16, 0.07], [rH * 0.5, 0.07, 0.05]]) for (let i = 0; i < nS; i++) {
      const a = at(-1 + 2 * i / nS), b = at(-1 + 2 * (i + 1) / nS);
      const r = new THREE.Mesh(new THREE.BoxGeometry(w, t, Math.hypot(b[2] - a[2], b[1] - a[1]) + 0.01), wood);
      r.position.set(a[0], (a[1] + b[1]) / 2 + hf - 0.02, (a[2] + b[2]) / 2); r.rotation.x = -Math.atan2(b[1] - a[1], b[2] - a[2]);
      pg.add(r);
    }
    group.add(tag(pg, 'roundhouse', P.name, P.what));
  }
  for (const isl of S.islands.list) {
    const u0 = isl.u[0], u1 = isl.u[1], closedFwd = u0 <= 0, closedAft = u1 >= 1;
    const top = u =>""")
rep("  islandGun: { stage: 3, name: 'Quarterdeck guns',", """  roundhouse: { stage: 3, name: 'Roundhouse',
    what: 'A deck over the after part of the quarterdeck, with the cabins under it. Steel (1805) calls it the roundhouse. It was also called the poop.' },
  islandGun: { stage: 3, name: 'Quarterdeck guns',""")

# 5. the gallery on Steel's waterline
rep("""  const Y = h => anchorY - (ft(hf.taffrailTop) - ft(h)) * FT;     // feet over the rabbet → model y
  const balconyDeckY""", """  /* r380: on a hull whose sheer table fixes Steel's waterline over the rabbet, every height is laid off from it, and the
     taffrail's top is the record's. r357 hung them all from the island's top, 1.5 m too low. */
  const WL = R.registerOn === 'waterline' && S.sheerTable && S.sheerTable.waterlineOverRabbetFt;
  const Y = h => WL ? (ft(h) - ft(WL)) * FT : anchorY - (ft(hf.taffrailTop) - ft(h)) * FT;     // feet over the rabbet → model y
  const balconyDeckY""")
rep("const floorY = i === 0 ? balconyDeckY : (qdY !== null ? qdY : balconyDeckY + 2.0);",
    """/* on the waterline (r380): Steel's lower gallery rises from the second counter to the middle stool, level with the
       balcony at the quarterdeck's end, and the upper from there to the roundhouse (Book II, the sheer draught) */
    const floorY = WL ? (i === 0 ? Y(hf.upperCounter) : qdY)
      : i === 0 ? balconyDeckY : (qdY !== null ? qdY : balconyDeckY + 2.0);""")
rep("st.topY = i + 1 < storeys.length ? storeys[i + 1].floorY : anchorY - 0.25;\n    st.sillM = Math.max(0, Math.min(SILL_M,",
    "st.topY = i + 1 < storeys.length ? storeys[i + 1].floorY : WL && H.poopDeck(1) !== null ? H.poopDeck(1) : anchorY - 0.25;\n    const want = WL && i === storeys.length - 1 ? ft(hf.breastrailOverDeck) * FT : SILL_M;   // the upper rim rail ranges to the balcony's breastrail\n    st.sillM = Math.max(0, Math.min(want,")
rep("balconyDeckY: +balconyDeckY.toFixed(3), modelDeckY: +H.deck(1).toFixed(3),",
    "taffrailY: +Y(hf.taffrailTop).toFixed(3), registerOn: WL ? 'waterline' : 'taffrailTop',\n    balconyDeckY: +balconyDeckY.toFixed(3), modelDeckY: +(WL ? qdY + (R.quarterDeckRoundUpM || 0) : H.deck(1)).toFixed(3),")
rep("return { P, storeys, anchorY, lowerCounterY:", "return { P, storeys, anchorY, taffrailY: WL ? Y(hf.taffrailTop) : null, taffrailDepthM: hf.taffrailDepth ? ft(hf.taffrailDepth) * FT : null,\n           lowerCounterY:")
rep("const yF = Math.min(QG.upperCounterY, S0.floorY - 0.4), fin = [];", "const yF = QG.taffrailY !== null ? QG.lowerCounterY : Math.min(QG.upperCounterY, S0.floorY - 0.4), fin = [];")
rep("for (const zm of [QG.lowerCounterY, QG.upperCounterY, ...QG.storeys.map(st => st.floorY)]) {",
    "for (const zm of [QG.lowerCounterY, QG.upperCounterY, ...QG.storeys.map(st => st.floorY).filter(y => Math.abs(y - QG.upperCounterY) > 0.05)]) {")
rep("""  if ((rows || S.gunDecks) && islT !== null) {
    const halfT""", """  if (QG && QG.taffrailY !== null && islT !== null && QG.taffrailY > islT + 0.1) {
    /* r380: STEEL'S TAFFRAIL IS A BOARD, NOT A RAIL. Its upper part stands 50 ft 6 in over the rabbet and it is 3 ft 4 in
       deep (Folio LI rows H, G), so it stands from over the upper lights to 0.7 m over the top of the side. Its crown is
       drawn as one round between the quarter-pieces; Steel lets the builder "consult his own fancy" in the breaks. */
    const halfT = halfAt(fb) * 0.97, yC = QG.taffrailY, yL = yC - (QG.taffrailDepthM || 1.0), sh = new THREE.Shape(), N = 24;
    const crown = f => islT + (yC - islT) * Math.pow(Math.cos(f * Math.PI / 2), 0.8);
    sh.moveTo(-halfT, yL); sh.lineTo(halfT, yL);
    for (let k = N; k >= 0; k--) { const f = -1 + 2 * k / N; sh.lineTo(f * halfT, Math.max(yL + 0.2, crown(f))); }
    sh.closePath();
    const tm = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.10, bevelEnabled: false }), mats.woodDark);
    tm.rotation.y = Math.PI / 2; tm.position.set(xF + 0.005, 0, 0);
    tm.userData.taffrailBoard = { top: +yC.toFixed(3), foot: +yL.toFixed(3) };
    g.add(tag(tm, 'taffrail'));
    const pts = []; for (let k = 0; k <= N; k++) { const f = -1 + 2 * k / N; pts.push(new THREE.Vector3(xF + 0.055, crown(f), f * halfT)); }
    g.add(tag(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, B * 0.007, 6, false), mats.woodPale), 'taffrail'));
  } else if ((rows || S.gunDecks) && islT !== null) {
    const halfT""")
open(p, 'w', encoding='utf-8').write(s)
print('ok')
s = open(p, encoding='utf-8').read()
rep("const footY = footRec != null ? footRec : base + lower * 0.11;", """/* ⚠ r380: A BOOM SWINGS OVER THE DECK BUILT OVER ITS MAST'S FOOT, AND OVER THE TAFFRAIL. The class foot, 0.11 of the
         lower mast over the deck the mast steps on, put the 74's spanker boom 0.4 m under her quarterdeck's barricade and
         out through her stern from r343, and under the roundhouse's deck from r380. Where a timber island stands over the
         mast's foot and no record places the boom, the jaws stand BOOM_OVER_DECK over the deck walked on (topDeck), a
         CLASS figure, where that is higher; and the cock is what clears the stern's top by a hand's breadth. */
      const BOOM_OVER_DECK = 1.4;
      const overTop = footRec == null && !S.iron && S.build !== 'steel' && S.build !== 'iron' ? H.topDeck(u) : null;
      const footY = footRec != null ? footRec : Math.max(base + lower * 0.11, overTop !== null ? overTop + BOOM_OVER_DECK : -Infinity);""")
rep("const cock = Math.max(BOOM_COCK_MIN, cockClear);\n      const cockFrom = cock > BOOM_COCK_MIN + 1e-9 ? \"the platform's clearance\" : 'class minimum';",
"""const sternX = (0.5) * L + H.rake(1), qgS = overTop !== null ? quarterGallerySpec(S, H) : null;
      const sternTop = overTop === null || H.islandTop(1) === null || footX + boomL * Math.cos(BOOM_COCK_MIN) < sternX ? null
        : Math.max(H.islandTop(1) + B * 0.055 * 0.35 + B * 0.011, qgS && qgS.taffrailY !== null ? qgS.taffrailY + B * 0.007 : -Infinity);
      const cockStern = sternTop === null ? -Infinity : Math.atan2(sternTop + 0.10 + rBoom - footY, sternX - footX);
      const cock = Math.max(BOOM_COCK_MIN, cockClear, cockStern);
      const cockFrom = cock <= BOOM_COCK_MIN + 1e-9 ? 'class minimum' : cockStern > cockClear ? "the taffrail's clearance" : "the platform's clearance";""")
rep("""          : 'what clears the compass platform’s box by a hand’s breadth at its near face'}.`));""",
    """          : cockFrom === "the taffrail's clearance" ? 'what carries it over the taffrail by a hand’s breadth'
          : 'what clears the compass platform’s box by a hand’s breadth at its near face'}.`));""")
open(p, 'w', encoding='utf-8').write(s)
s = open(p, encoding='utf-8').read()
# the sternpost stops under the lights
rep("""  for (let i = 0; i <= N; i++) {
    const f = i / N;
    const u = aft ? 1 - (1 - f) * 0.10 : f * 0.10;""", """  /* ⚠ A STERNPOST ENDS UNDER THE STERN LIGHTS (round 380). The class post runs to the sheer, so on every hull with lights
     across her stern its head stood out through the middle of the lowest tier. The real post ends at the wing transom,
     under the counter; here it ends at the lower counter where the record has one (quarterGallery), else 0.05 m under
     the lowest tier's frame (buildStern's rowZ and wh). Not where a straight post's record gives its own head. */
  const fTop = (() => {
    const QG = aft && !SPL && S.sternLights ? quarterGallerySpec(S, H) : null, fb = H.sheer(1.0), rows = S.sternLights || 0;
    if (!aft || SPL || !rows) return 1;
    const yT = QG && QG.taffrailY !== null ? QG.lowerCounterY
      : (QG && QG.storeys.length === rows ? QG.storeys[0].lightY : fb * (rows === 1 ? 0.55 : 0.42)) - fb * 0.08 - 0.05;
    let a = 0, b = 1;
    for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (surfacePoint(S, H, 1 - (1 - m) * 0.10, m)[1] < yT) a = m; else b = m; }
    return (a + b) / 2;
  })();
  for (let i = 0; i <= N; i++) {
    const f = i / N * fTop;
    const u = aft ? 1 - (1 - f) * 0.10 : f * 0.10;""")
# the gallery's lights lean with the bay
rep("      lg.rotation.y = -Math.atan2(sgn * nz, nx);      // the group's +x points out of the bay",
"""      /* r380: and leans with the bay, whose side draws in upward with the side it stands on. A light stood plumb sank
         its upper panes into the lower storey's wall. */
      const pt = at(st.lightY + st.lightH / 2, s), pb = at(st.lightY - st.lightH / 2, s);
      lg.rotation.order = 'YXZ';
      lg.rotation.z = -Math.atan2((pt[0] - pb[0]) * nx + (pt[1] - pb[1]) * nz, st.lightH);
      lg.rotation.y = -Math.atan2(sgn * nz, nx);      // the group's +x points out of the bay""")
open(p, 'w', encoding='utf-8').write(s)
s = open(p, encoding='utf-8').read()
# the gallery's glass and sash stand clear of the wall behind them
rep("sheet.position.x = 0.005; lg.add(tag(sheet, 'gallery'));", "sheet.position.x = 0.025; lg.add(tag(sheet, 'gallery'));   // r380: 1.5 cm proud fought the wall from a ship's length off")
rep("bar.position.set(0.02, 0, -st.lightW / 2 + (c / plC) * st.lightW); lg.add", "bar.position.set(0.04, 0, -st.lightW / 2 + (c / plC) * st.lightW); lg.add")
rep("bar.position.set(0.02, -st.lightH / 2 + (r / plR) * st.lightH, 0); lg.add", "bar.position.set(0.04, -st.lightH / 2 + (r / plR) * st.lightH, 0); lg.add")
open(p, 'w', encoding='utf-8').write(s)
