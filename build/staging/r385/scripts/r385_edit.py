R='/Users/augustgweon/Ships/'; B=R+'build/staging/r385/'
t=open(B+'hull.head.js').read()
def s(a,b,n=1):
    global t
    assert t.count(a)==n,(t.count(a),a[:90]); t=t.replace(a,b)
# 1. the cards
s("  portLid: { stage: 3, name: 'Port lids',", r"""  breastwork: { stage: 3, name: 'Breast rail',
    what: 'The rail across the end of a raised deck, where it looks down into the waist. The breast beam under it is the deck\'s end.' },
  belfry: { stage: 3, name: 'Belfry',
    what: 'The frame the ship\'s bell hangs in, at the after end of the forecastle. The bell was struck every half-hour.' },
  deckWay: { stage: 3, name: 'Ladderway',
    what: 'An opening in a deck with a ladder in it.' },
  deckGrating: { stage: 3, name: 'Deck gratings',
    what: 'Lattice covers over the spaces between two beams. Air and light go down through them.' },
  braceBitts: { stage: 3, name: 'Brace bitts',
    what: 'Two posts and a cross-piece abaft the main mast, for making ropes fast.' },
  galleyFunnel: { stage: 3, name: 'Galley funnel',
    what: 'The chimney of the ship\'s cooking hearth, which stands under the forecastle.' },
  portLid: { stage: 3, name: 'Port lids',""")
# 2. a recorded breast rail replaces the island's solid breast wall
s("    const breast = isl.breastM ? (u => iDeck(u) + isl.breastM) : null;",
"""    /* r385: where deckWorks gives the end a breast rail, the wall ends at the deck and buildDeckWorks draws the rail */
    const railed = S.deckWorks && S.deckWorks.breasts && S.deckWorks.breasts[isl.name];
    const breast = isl.breastM ? (u => iDeck(u) + (railed ? -0.005 : isl.breastM)) : null;""")
# 3. a grating on a raised deck lies on that deck's line
s("const hx = l / 2, hz = w / 2, line = hatchLine(S, H, x, hx + K.headT);","const hx = l / 2, hz = w / 2, line = h.line || hatchLine(S, H, x, hx + K.headT);")
s("  gg.userData.hatch = { name: h.name,","  if (h.line) { gg.userData.deckWay = { name: h.name, x: +x.toFixed(4), l, w }; return gg; }\n  gg.userData.hatch = { name: h.name,")
s("  accMesh(A, wood, 'hatch-board');\n","  if (h.open) A.idx.length = 0;                 // r385: a ladderway has coamings and no board\n  else accMesh(A, wood, 'hatch-board');\n")
# 4. the works
s("function seatClassCapstans(S, group, mats) {", r"""/* ── THE FURNITURE OF THE RAISED DECKS (hull.deckWorks, round 385) ───────────────────────────────
   Until r385 the 74's quarterdeck and forecastle were bare plank from end to end, and each ended at the waist in a solid
   tarred wall 1.0 m high. Steel's tables (Folios XLII, XLIII, XLIV, XLVI and XLVII) give every rate the breast beam and its
   rail, the belfry, the steam gratings and the galley funnel's coaming, the ladderways, the gratings before the great cabin
   and the brace bitts. The record holds his figures; his text (Book II, djvu lines 17440-17600 and 17912-17935) says where
   each stands. A height over the BEAM is less by the plank over the DECK. */
function deckWorksLayout(S, H) {
  const D = S.deckWorks, L = S.lwl, xAt = u => (u - 0.5) * L + H.rake(u), isl = n => S.islands.list.find(i => i.name === n);
  const uAtX = x => { let a = 0, b = 1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (xAt(m) < x) a = m; else b = m; } return (a + b) / 2; };
  const F = isl('Forecastle'), Q = isl('Quarterdeck'), xF = xAt(F.u[1]), xQ = xAt(Q.u[0]), ms = S.masts.map(m => m.at).sort((a, b) => a - b).map(xAt);
  const deckY = x => { const u = uAtX(x); return H.islandDeck(u); };
  const lineAt = (x, r) => { const a = deckY(x - r), b = deckY(x + r); return { y0: (a + b) / 2, m: (b - a) / (2 * r), bad: 0, half: 9, u: uAtX(x), drop: () => 0 }; };
  const cap = capstanStations(S).find(c => /^Main/.test(c.name)), xC = (cap.u - 0.5) * L;
  const W = D.quarterLadder, G = D.quarterGratings, BB = D.braceBitts, out = { xF, xQ, deckY, lineAt, uAtX, xAt };
  /* the ladderway's after side is the capstan room's fore side: half the partners' breadth before the capstan's centre */
  out.ladder = { l: W.lenM, w: W.widM, x: xC - D.capstanPartnersM / 2 - D.coaming.headM - W.lenM / 2 };
  /* the brace bitts abaft the main mast, clear of whatever is fixed round it */
  out.bitts = { x: ms[1] + BB.abaftMastM, z: BB.halfSpreadM };
  /* a grating in each of the four beam spaces before the ladderway, or as many of them as lie abaft the bitts' cross-piece */
  const pitch = G.deckLenM / (G.beams - 1), open = pitch - G.beamSidedM, xLim = out.bitts.x + BB.headM / 2 + BB.crossBroadM + 0.05;
  out.gratings = [];
  for (let k = 0; k < G.spaces; k++) { const x = out.ladder.x - W.lenM / 2 - G.beamSidedM - open / 2 - k * pitch;
    if (x - open / 2 - D.coaming.headM > xLim) out.gratings.push({ l: open, w: G.widM, x }); }
  /* the galley funnel over the hearth, half way between the fore mast and the forecastle's end, a steam grating on each side */
  const Y = D.galley, fp = Y.deckLenM / (Y.beams - 1), fo = fp - Y.beamSidedM;
  out.funnel = { x: ms[0] + (xF - ms[0]) * Y.atFrac };
  out.steam = [-1, 1].map(sg => ({ l: fo, w: Y.gratingWidM, x: out.funnel.x + sg * (Y.funnelClearM / 2 + Y.funnelThickM + Y.coamM[0] + 0.04 + fo / 2) }));
  out.foreLadder = { l: D.foreLadder.lenM, w: D.foreLadder.widM, x: ms[0] - D.foreLadder.aforeMastM };
  out.belfry = { x: xF - D.breasts.Forecastle.beamSidedM - D.belfry.broadM / 2 };
  return out;
}
function buildDeckWorks(S, group, mats) {
  const H = hullSurface(S), D = S.deckWorks, Y = deckWorksLayout(S, H), P = D.plankM, { deckY } = Y;
  const oak = new THREE.MeshStandardMaterial({ color: 0x7a5c3a, roughness: 0.78 }), iron = new THREE.MeshStandardMaterial({ color: 0x23221f, roughness: 0.72, metalness: 0.25 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xa98544, roughness: 0.42, metalness: 0.75 });
  const acc = () => { const p = [], n = [], ix = [];
    return { box(x0, x1, y0, y1, z0, z1) {
        const c = [[x0, x1], [y0, y1], [z0, z1]];
        for (let a = 0; a < 3; a++) for (const s of [0, 1]) { const b = (a + 1) % 3, d = (a + 2) % 3, k = p.length / 3;
          for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const v = []; v[a] = c[a][s]; v[b] = c[b][i]; v[d] = c[d][j]; p.push(...v); const q = [0, 0, 0]; q[a] = s ? 1 : -1; n.push(...q); }
          if (s) ix.push(k, k + 1, k + 2, k, k + 2, k + 3); else ix.push(k, k + 2, k + 1, k, k + 3, k + 2); } },
      mesh(mat, name) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix);
        const m = new THREE.Mesh(g, mat); m.name = name; return m; } }; };
  const put = (o, key, name, txt, rec) => { const g = new THREE.Group(); for (const m of o) g.add(m); if (rec) g.userData.deckWork = rec; group.add(tag(g, key, name, PARTS[key].what + ' ' + txt)); return g; };
  const m2 = v => v.toFixed(2);
  /* the breast beam, the planks' ends over it, and the rail; the forecastle's rail breaks at the belfry */
  for (const [name, aft] of [['Forecastle', true], ['Quarterdeck', false]]) {
    const R = D.breasts[name], xe = aft ? Y.xF : Y.xQ, sg = aft ? -1 : 1, ue = Y.uAtX(xe), hb = Math.abs(surfacePoint(S, H, ue, 1)[2]), A = acc(), B = acc();
    const yD = deckY(xe + sg * 1e-4), X = (a, b) => [Math.min(xe + sg * a, xe + sg * b), Math.max(xe + sg * a, xe + sg * b)];
    B.box(...X(0.01, R.beamSidedM), yD - P - R.beamDeepM, yD - P, -hb + 0.06, hb - 0.06);
    B.box(...X(-0.02, 0.06), yD - P, yD - 0.004, -hb + 0.06, hb - 0.06);
    const mid = R.beamSidedM / 2, hz = hb - 0.16, gap = aft ? D.belfry.clearM / 2 + D.belfry.thickM : 0;
    const zs = []; const n = R.stanchions;
    for (let i = 0; i < n; i++) { const z = -hz + 2 * hz * i / (n - 1); if (Math.abs(z) > gap + 0.3 || !gap) zs.push(z); }
    if (gap) zs.push(-gap - 0.09, gap + 0.09);
    const spans = gap ? [[-hz - 0.1, -gap - 0.004], [gap + 0.004, hz + 0.1]] : [[-hz - 0.1, hz + 0.1]];
    for (const z of zs) { const q = R.headM / 2, h = R.heelM / 2;
      const yTop = R.headOverBeamM ? yD - P + R.headOverBeamM : yD - P + R.railTopOverBeamM - R.railThickM;
      A.box(xe + sg * mid - q, xe + sg * mid + q, yD, yTop, z - q, z + q);
      if (h > q) A.box(xe + sg * mid - h, xe + sg * mid + h, yD, yD + 0.18, z - h, z + h); }
    const rail = (under, t, w) => { for (const [a, b] of spans) A.box(xe + sg * mid - w / 2, xe + sg * mid + w / 2, yD - P + under, yD - P + under + t, a, b); };
    if (R.headOverBeamM) rail(R.railUnderOverBeamM, R.railThickM, R.railBroadM);   // the timber heads stand up through it
    else { rail(R.railTopOverBeamM - R.railThickM, R.railThickM, R.railBroadM); rail(R.lowerTopOverBeamM - R.railThickM, R.railThickM, R.lowerBroadM); }
    put([A.mesh(oak, 'breast-rail'), B.mesh(oak, 'breast-beam')], 'breastwork', name + ' breast rail',
      R.headOverBeamM ? `Its rail is ${m2(R.railUnderOverBeamM + R.railThickM - P)} m over the deck and the heads of its stanchions stand ${m2(R.headOverBeamM - P)} m over it. Ropes were made fast to the heads. The sizes are Steel's for a 74 (1805). How many stanchions there were is a class figure.`
        : `Its upper rail is ${m2(R.railTopOverBeamM - P)} m over the deck and its lower rail ${m2(R.lowerTopOverBeamM - P)} m. The sizes are Steel's for a 74 (1805). How many stanchions there were, and the rails' breadth, are class figures.`,
      { kind: 'breast', name, x: xe, yD });
  }
  /* the belfry */
  { const R = D.belfry, x = Y.belfry.x, yD = deckY(x), A = acc(), z0 = R.clearM / 2, yT = yD - P + R.overBeamM, b = R.broadM / 2;
    for (const s of [-1, 1]) A.box(x - b, x + b, yD - 0.02, yT, Math.min(s * z0, s * (z0 + R.thickM)), Math.max(s * z0, s * (z0 + R.thickM)));
    A.box(x - b - 0.04, x + b + 0.04, yT, yT + R.topM, -z0 - R.thickM - 0.06, z0 + R.thickM + 0.06);
    const r = R.bellDiaM / 2, pr = [[0.02, 0], [0.30, 0], [0.48, -0.10], [0.55, -0.38], [0.62, -0.85], [0.78, -1.25], [1, -1.55], [0.92, -1.58]].map(([a, y]) => new THREE.Vector2(a * r, y * r));
    const bell = new THREE.Mesh(new THREE.LatheGeometry(pr.reverse(), 24), brass); bell.position.set(x, yT - 0.07, 0); bell.name = 'bell';
    const C = acc(); C.box(x - 0.03, x + 0.03, yT - 0.08, yT - 0.005, -z0 - 0.01, z0 + 0.01); C.box(x - 0.015, x + 0.015, yT - 0.07 - 1.7 * r, yT - 0.07, -0.015, 0.015);
    put([A.mesh(oak, 'belfry-frame'), bell, C.mesh(iron, 'belfry-iron')], 'belfry', 'Belfry',
      `Its two stanchions are ${m2(R.broadM)} m broad and stand ${m2(R.overBeamM - P)} m over the deck, ${m2(R.clearM)} m apart (Steel, 1805). The bell's size is a class figure.`, { kind: 'belfry', x, yD }); }
  /* the ladderways, the gratings, and the galley's funnel */
  const K = (c, up) => ({ bar: D.gratingBarM[0], open: D.gratingBarM[1], k: 1, coamH: up, coamT: c[0], headT: c[1] });
  const up = D.coaming.deepM - D.coaming.scoredM - P, KQ = K([D.coaming.broadM, D.coaming.headM], up);
  const way = (q, k, open, name) => buildGrating(S, H, mats, { name, x: q.x, l: q.l, w: q.w, K: k, open, line: Y.lineAt(q.x, q.l / 2 + k.headT) });
  const railing = (q, k, N) => { const A = acc(), ln = Y.lineAt(q.x, q.l / 2 + k.headT), n = N.newelM / 2, t = N.railM, hx = q.l / 2 + k.headT / 2, hz = q.w / 2 + k.coamT / 2, yc = ln.y0 + k.coamH;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) A.box(q.x + sx * hx - n, q.x + sx * hx + n, yc - 0.02, ln.y0 + N.headM, sz * hz - n, sz * hz + n);
    for (const top of [N.upperTopM, k.coamH + N.lowerOverCoamM]) {
      for (const sz of [-1, 1]) A.box(q.x - hx, q.x + hx, ln.y0 + top - t, ln.y0 + top, sz * hz - t / 2, sz * hz + t / 2);
      A.box(q.x - hx - t / 2, q.x - hx + t / 2, ln.y0 + top - t, ln.y0 + top, -hz, hz); }
    return A.mesh(oak, 'way-rail'); };
  const gr = Y.gratings.map(q => way(q, KQ, false, 'Quarterdeck grating'));
  put([way(Y.ladder, KQ, true, 'Quarterdeck ladderway'), railing(Y.ladder, KQ, D.ladderRail)], 'deckWay', 'Quarterdeck ladderway',
    `It is ${m2(Y.ladder.l)} m fore and aft and ${m2(Y.ladder.w)} m across, just before the main capstan's room, with a rail round three sides of it (Steel, 1805). The ladder inside it is not drawn.`, { kind: 'ladder' });
  if (gr.length) put(gr, 'deckGrating', 'Quarterdeck gratings', `Steel's text opens the four beam spaces before the ladderway with gratings. ${gr.length === 4 ? 'All four are' : ['', 'One', 'Two', 'Three'][gr.length] + ' of them ' + (gr.length > 1 ? 'are' : 'is')} drawn${gr.length === 4 ? '' : ', because the brace bitts stand where the rest would be'}.`, { kind: 'gratings', n: gr.length });
  const KF = K([D.galley.coamM[0], D.galley.coamM[0]], D.galley.coamM[1] - 0.0254 - P);
  put(Y.steam.map(q => way(q, KF, false, 'Steam grating')), 'deckGrating', 'Steam gratings', 'They stand over the galley, one before and one abaft its funnel, and let the steam of the coppers out (Steel, 1805).', { kind: 'steam' });
  put([way(Y.foreLadder, KF, true, 'Forecastle ladderway')], 'deckWay', 'Forecastle ladderway', `It is ${m2(Y.foreLadder.l)} m fore and aft and ${m2(Y.foreLadder.w)} m across, before the fore mast, and leads down to the beakhead (Steel, 1805). The ladder inside it is not drawn.`, { kind: 'foreLadder' });
  { const R = D.galley, x = Y.funnel.x, yD = deckY(x), A = acc(), c = R.funnelClearM / 2, o = c + R.funnelThickM, yT = H.deck(Y.uAtX(x)) + R.funnelTopOverUpperM;
    for (const s of [-1, 1]) { A.box(x - o, x + o, yD - 0.02, yT, Math.min(s * c, s * o), Math.max(s * c, s * o)); A.box(Math.min(x + s * c, x + s * o), Math.max(x + s * c, x + s * o), yD - 0.02, yT, -c, c); }
    const V = acc(), f = R.flueM / 2; V.box(x - c, x + c, yD + 0.004, yD + 0.01, -c, c); V.box(x - f, x + f, yD + 0.01, yD + R.flueHighM, -f, f); V.box(x - f - 0.06, x + f + 0.06, yD + R.flueHighM, yD + R.flueHighM + 0.05, -f - 0.06, f + 0.06);
    put([A.mesh(oak, 'funnel-coaming'), V.mesh(iron, 'funnel-flue')], 'galleyFunnel', 'Galley funnel',
      `It comes up through a coaming ${m2(R.funnelClearM)} m square, whose top Steel (1805) puts ${m2(R.funnelTopOverUpperM)} m over the upper deck. The funnel's own size and height are class figures.`, { kind: 'funnel', x, yD, yT }); }
  /* the brace bitts */
  { const R = D.braceBitts, { x, z } = Y.bitts, yD = deckY(x), A = acc(), h = R.headM / 2, w = R.heelAthwartM / 2, cT = yD + R.crossTopM, cL = z + w + R.crossEndsM;
    for (const s of [-1, 1]) { A.box(x - h, x + h, yD - 0.02, cT, s * z - w, s * z + w); A.box(x - h, x + h, cT, yD + R.overDeckM, s * z - h, s * z + h); }
    A.box(x + h - R.scoredM, x + h - R.scoredM + R.crossBroadM, cT - R.crossDeepM, cT + 0.002, -cL, cL);
    put([A.mesh(oak, 'brace-bitts')], 'braceBitts', 'Brace bitts', `The posts stand ${m2(R.overDeckM)} m over the deck, and the top of the cross-piece ${m2(R.crossTopM)} m (Steel, 1805). How far apart the posts stand is a class figure.`, { kind: 'bitts', x, yD }); }
}

function seatClassCapstans(S, group, mats) {""")
s("  if (FINE && S.islands) buildIslands(S, group, hullMat, mats);","  if (FINE && S.islands) buildIslands(S, group, hullMat, mats);\n  if (FINE && S.deckWorks) buildDeckWorks(S, group, mats);")
open(R+'web/js/hull.js','w').write(t)
