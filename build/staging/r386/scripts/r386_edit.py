import os
R=os.path.expanduser('~/Ships/'); src=open(R+'build/staging/r386/hull.head.js').read()
def rep(a,b,n=1):
    global src
    assert src.count(a)==n,(src.count(a),a[:90]); src=src.replace(a,b)
# 1 the coil: a fall on a cross-piece hangs its coil on the face away from the mast
rep("""  for (const p of pins) {
    const sgn = Math.sign(p.z) || 1;
""","""  for (const p of pins) {
    const sgn = Math.sign(p.z) || 1;
    /* r386: on a cross-piece, which lies athwart, the coil hangs on its face, the loops in the plane of that face */
    if (p.coil) { const at = pos.length; loop(0, 0, 0, 0.085, p.coil.b); loop(0, -0.02, 0.035, 0.06, p.coil.b - 0.03);
      for (let k = at; k < pos.length; k += 3) { const [a, b, c] = [pos[k], pos[k + 1], pos[k + 2]]; pos[k] = p.x + p.coil.dx + Math.sign(p.coil.dx) * c; pos[k + 1] = p.y - 0.085 - p.coil.b + b; pos[k + 2] = p.z - Math.sign(p.coil.dx) * a; } continue; }
""")
# 2 the lead
rep("""    const capHalf = Math.abs(surfacePoint(S, H, best.u, 1)[2]);
    if (Math.abs(from.z)""","""    if (best.foot === 'bitts') rec.foot = 'bitts';
    if (best.coil) rec.coil = best.coil;
    /* r386: the pin is on the deck below: the fall goes down through the scuttle beside the mast */
    if (best.thru) { const th = new THREE.Vector3(...best.thru); list.push([from, th], [th, head]); rec.lead = 'through the deck'; rec.thru = R3(th); rec.yDeck = best.yDeck; belayed.push(rec); return rec; }
    const capHalf = Math.abs(surfacePoint(S, H, best.u, 1)[2]);
    if (Math.abs(from.z)""")
# 3 the bitts
rep("""  const addFifeRail = (mi, u, xm, yD, rM) => {
    if (!belayPins.length || !BELAY) return null;
""","""  /* ── r386: THE JEER AND TOPSAIL-SHEET BITTS ──────────────────────────────────────────
     Two pairs of posts, one before the mast and one abaft it, each with a cross-piece on the
     side away from the mast (hull.mastBitts; layout in mastBittsLayout, which buildDeckWorks
     reads too). A fall is made fast to an iron pin through a cross-piece. Where the bitts stand
     under the deck the rest of the gear is worked on, the fall goes down through the scuttle
     beside the mast. The pins take the fife rail's place in the pool: rail 'fife' is the mast's
     foot, and `foot` says which fixture it is. */
  const addBitts = (mi, u, rM) => {
    const M = mastBittsLayout(S, H)[mi]; if (!M) return null;
    const R = M.R, pins = [], cut = R.scuttle;
    for (const P of M.pairs) {
      const n = Math.max(2, Math.floor((P.half - 0.10) / R.pinPitchM)), y = P.yTop - R.crossDeepM / 2 + 0.03;
      for (const sgn of [-1, 1]) for (let k = 0; k <= n; k++) {
        const z = P.half - 0.08 - k * R.pinPitchM;
        if (z < 0.08 || Math.abs(z - P.zPost) < R.squareM / 2 + 0.04) continue;
        /* before the mast a fall from aloft reaches the ends of the cross-piece only: the pole and the yard are in the way of the middle */
        const free = cut || P.sg > 0 || z > P.zPost;
        const b = Math.min(0.17, (y - 0.085 - 0.13 - (P.yDeck + P.camber)) / 2 - 0.012);
        const p = { x: P.xCross, y, z: sgn * z, sgn, u, rail: free ? 'fife' : 'fife-fore', foot: 'bitts', mast: mi, used: null,
          coil: { dx: +(P.sg * (R.crossBroadM / 2 + 0.03)).toFixed(3), b: +b.toFixed(3) } };
        if (cut) { const f = (P.xCross - M.pairs[0].xCross) / (M.pairs[1].xCross - M.pairs[0].xCross), w = 0.5 * cut.lenM - 0.10;
          p.thru = [M.x + (f ? w * (1 - 0.3 * k) : -w * (1 - 0.3 * k)), M.yWork + 0.04, sgn * (M.zScuttle + (k % 2 ? 0.06 : -0.06))]; p.yDeck = +P.yDeck.toFixed(3); }
        pins.push(p);
      }
    }
    belayPins.push(...pins);
    const rec = { mast: mi, u, bitts: M, mastR: +rM.toFixed(3), x: +M.x.toFixed(3), pins: pins.map(p => [p.x, p.y, p.z].map(q => +q.toFixed(3))) };
    BELAY.fifeRails.push(rec); return rec;
  };
  const addFifeRail = (mi, u, xm, yD, rM) => {
    if (!belayPins.length || !BELAY) return null;
    if (S.mastBitts && S.mastBitts.masts[mi]) return addBitts(mi, u, rM);
""")
# 4 the cards
rep("""        const where = bl.every(b => b.rail === 'fife') ? 'on the fife rail at the mast’s foot' : 'on the pin rail';""",
"""        const where = bl.length && bl.every(b => b.foot === 'bitts') ? 'in the cross-pieces of the bitts round the mast' : bl.every(b => b.rail === 'fife') ? 'on the fife rail at the mast’s foot' : 'on the pin rail';""")
rep("""          + ' The falls come down the mast\\'s side abaft the yard to the fife rail' + (nUp ?""","""          + ' The falls come down the mast\\'s side abaft the yard to the ' + footName + (nUp ?""")
rep("""to the bulwark\\'s pin rail when the fife rail is full' : '') + '.';""","""to the bulwark\\'s pin rail when no pin is free there' : '') + '.';""")
rep("""b.rail === 'fife').length} on the fife rail); the falls""","""b.rail === 'fife').length} on the ${footName}); the falls""",2)
rep("""        const nUp = gearRec.tiers.filter(t => t.k > 0).length;
""","""        const nUp = gearRec.tiers.filter(t => t.k > 0).length, footName = S.mastBitts && S.mastBitts.masts[mi] ? 'bitts' : 'fife rail';
""")
rep("""belayed.map(b => ({ x: b.pin[0], y: b.pin[1], z: b.pin[2] }))""","""belayed.map(b => ({ x: b.pin[0], y: b.pin[1], z: b.pin[2], coil: b.coil }))""")
rep("""    top: +(b.pin[1] - 0.105 + 0.024).toFixed(3), bottom: +(b.pin[1] - 0.105 - 0.55 - 0.024).toFixed(3) }));""",
"""    top: +(b.coil ? b.pin[1] - 0.085 + 0.024 : b.pin[1] - 0.105 + 0.024).toFixed(3), bottom: +(b.coil ? b.pin[1] - 0.085 - 2 * b.coil.b - 0.024 : b.pin[1] - 0.105 - 0.55 - 0.024).toFixed(3) }));""")
rep("""or the fife rail at a mast’s foot: a 0.55 m hank""","""the fife rail at a mast’s foot, or the cross-piece of its bitts: a 0.55 m hank""")
# 5 drawing
rep("""      for (const fr of BF.fifeRails || []) {
""","""      for (const fr of BF.fifeRails || []) {
        if (fr.bitts) { buildMastBitts(S, group, fr, { wood, mkG, pushBoxTo, pinS, pinH, read }); continue; }
""")
rep("""  galleyFunnel: { stage: 3, name: 'Galley funnel',""","""  mastBitts: { stage: 3, name: 'Jeer and topsail-sheet bitts',
    what: 'Two pairs of posts round a mast, one pair before it and one abaft it, each with a cross-piece. The heavy ropes that come down the mast are made fast here: the jeers, which hoist the lower yard, the topsail sheets, and the clew garnets, which haul the corners of the lower sail up to its yard. The posts go down through the deck and step on the beams of the deck below.' },
  mastScuttle: { stage: 3, name: 'Scuttles beside the mast',
    what: 'Openings in the quarterdeck, one on each side of the main mast. Steel (1805) puts them there for lifting the pumps out.' },
  galleyFunnel: { stage: 3, name: 'Galley funnel',""")
rep("""function seatClassCapstans(S, group, mats) {""","""/* ── r386: THE JEER AND TOPSAIL-SHEET BITTS (hull.mastBitts) ─────────────────────────────
   Steel, 1805: Folio XLVII gives the pair round the fore mast, on the forecastle; Folio XXXIV the pair round the main mast,
   which stands on the UPPER deck, under the quarterdeck, with its heads tenoned into the quarterdeck's beams. Book II puts
   one pair before the mast and one abaft, the cross-piece on the fore side of the first and the after side of the second.
   One layout for the rig (which belays to them) and for the timber. */
function mastBittsLayout(S, H) {
  const out = {}; if (!S.mastBitts) return out;
  const L = S.lwl, masts = S.masts;
  for (const key of Object.keys(S.mastBitts.masts)) {
    const R = S.mastBitts.masts[key], mi = +key, mk = masts[mi], u0 = mk.at, isl = H.islandDeck(u0), under = R.deck === 'upper';
    const yWork = isl === null ? H.deck(u0) : isl, x = (u0 - 0.5) * L + H.rake(u0) + (R.mastDxM || 0);
    const pairs = [-1, 1].map(sg => {
      const px = x + sg * (sg < 0 ? R.foreM : R.aftM), up = u0 + sg * (sg < 0 ? R.foreM : R.aftM) / L;
      const zPost = R.clearM / 2 + R.squareM / 2, yDeck = under ? H.deck(up) : H.islandDeck(up), camber = under ? deckCamberAt(S, H, up, zPost) : 0;
      return { sg, x: px, zPost, half: R.clearM / 2 + R.squareM + R.crossEndsM, yDeck, camber, yTop: yDeck + camber + R.crossTopM,
        yHead: under ? yWork - S.deckWorks.plankM - 0.01 : yDeck + R.headM,
        xCross: px + sg * (R.squareM / 2 - R.scoredM + R.crossBroadM / 2) }; });
    out[mi] = { R, x, yWork, pairs, zScuttle: R.scuttle ? R.scuttle.zM : 0 };
  }
  return out;
}
function buildMastBitts(S, group, fr, K) {
  const M = fr.bitts, R = M.R, pos = [], idx = [], pp = [], pi = [], box = (a, x0, x1, y0, y1, z0, z1) => K.pushBoxTo(a[0], a[1], (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0);
  const T = [pos, idx], h = R.squareM / 2, m2 = v => v.toFixed(2), head = R.headM;
  for (const P of M.pairs) {
    for (const s of [-1, 1]) box(T, P.x - h, P.x + h, P.yDeck - 0.03, P.yHead, s * P.zPost - h, s * P.zPost + h);
    box(T, P.xCross - R.crossBroadM / 2, P.xCross + R.crossBroadM / 2, P.yTop - R.crossDeepM, P.yTop, -P.half, P.half);
  }
  const iron = new THREE.MeshStandardMaterial({ color: 0x23221f, roughness: 0.6, metalness: 0.35 });
  for (const p of fr.pins) box([pp, pi], p[0] - K.pinS / 2, p[0] + K.pinS / 2, p[1] - K.pinH / 2, p[1] + K.pinH / 2, p[2] - K.pinS / 2, p[2] + K.pinS / 2);
  const tm = new THREE.Mesh(K.mkG(pos, idx), K.wood), pm = new THREE.Mesh(K.mkG(pp, pi), iron);
  tm.userData.mastBitts = { mast: fr.mast }; pm.userData.mastBitts = { mast: fr.mast }; pm.userData.pins = fr.pins.slice(); tm.name = 'mast-bitts';
  group.add(tag(tm, 'mastBitts', 'Bitts of mast ' + fr.mast, PARTS.mastBitts.what + ` These are ${m2(R.squareM)} m square, and the top of each cross-piece is ${m2(R.crossTopM)} m over the deck. `
    + (head ? `Their heads stand ${m2(head)} m over the deck. ` : 'They stand on the upper deck, and their heads are let into the beams of the quarterdeck. ')
    + 'The sizes are Steel\\'s for a 74 (1805)' + (R.classNote ? '; ' + R.classNote : '') + '.'));
  group.add(tag(pm, 'mastBitts', 'Bitt pins', `${fr.pins.length} iron pins through the cross-pieces. Steel (1805) says that iron pins were driven through the bitts for making ropes fast. How many there were is a class figure.`));
  if (R.scuttle) { const g = new THREE.Group(), Cs = R.scuttle, H = hullSurface(S), uq = fr.u;
    const line = { y0: M.yWork, m: (H.islandDeck(uq + 0.5 / S.lwl) - H.islandDeck(uq - 0.5 / S.lwl)), bad: 0, half: 9, u: uq, drop: () => 0 };
    for (const s of [-1, 1]) { const q = buildGrating(S, H, S.__mats, { name: 'Scuttle', x: M.x, l: Cs.lenM, w: Cs.widM, K: { bar: 0.07, open: 0.06, k: 1, coamH: Cs.coamHM, coamT: 0.08, headT: 0.08 }, open: true, line }); q.position.z = s * M.zScuttle; g.add(q); }
    g.name = 'mast-scuttles'; group.add(tag(g, 'mastScuttle', null, PARTS.mastScuttle.what + ' The ropes that belay to the main bitts, on the deck below, go down through them in this model; Steel does not say where those ropes passed the quarterdeck. Their size is a class figure.')); }
}

function seatClassCapstans(S, group, mats) {""")
open(R+'web/js/hull.js','w').write(src)
src=open(R+'web/js/hull.js').read()
rep("""  const addBitts = (mi, u, rM) => {
    const M = mastBittsLayout(S, H)[mi]; if (!M) return null;""","""  const addBitts = (mi, u, xm, rM) => {
    const M = mastBittsLayout(S, H, mi, xm);""")
rep("return addBitts(mi, u, rM);","return addBitts(mi, u, xm, rM);")
rep("""function mastBittsLayout(S, H) {
  const out = {}; if (!S.mastBitts) return out;
  const L = S.lwl, masts = S.masts;
  for (const key of Object.keys(S.mastBitts.masts)) {
    const R = S.mastBitts.masts[key], mi = +key, mk = masts[mi], u0 = mk.at, isl = H.islandDeck(u0), under = R.deck === 'upper';
    const yWork = isl === null ? H.deck(u0) : isl, x = (u0 - 0.5) * L + H.rake(u0) + (R.mastDxM || 0);
    const pairs""","""function mastBittsLayout(S, H, mi, x) {
    const L = S.lwl, R = S.mastBitts.masts[mi], u0 = S.masts[mi].at, under = R.deck === 'upper', yWork = H.islandDeck(u0);
    const pairs""")
rep("""    out[mi] = { R, x, yWork, pairs, zScuttle: R.scuttle ? R.scuttle.zM : 0 };
  }
  return out;
}""","""    return { R, x, yWork, pairs, zScuttle: R.scuttle ? R.scuttle.zM : 0 };
}""")
rep("buildGrating(S, H, S.__mats,","buildGrating(S, H, K.mats,")
rep("{ wood, mkG, pushBoxTo, pinS, pinH, read }","{ wood, mats, mkG, pushBoxTo, pinS, pinH }")
open(R+'web/js/hull.js','w').write(src)
src=open(R+'web/js/hull.js').read()
rep("const free = cut || P.sg > 0 || z > P.zPost;","const free = z > P.zPost || (P.sg > 0 && !cut);   // nor, through a scuttle, the middle of either")
rep("sgn * (M.zScuttle + (k % 2 ? 0.06 : -0.06))]","sgn * (M.zScuttle + 0.14 - 0.03 * k)]")
open(R+'web/js/hull.js','w').write(src)
