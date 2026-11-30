R='/Users/augustgweon/Ships/'; B=R+'build/staging/r383/'
t=open(B+'hull.before.js').read()
def s(a,b,n=1):
    global t
    assert t.count(a)==n,(t.count(a),a[:90]); t=t.replace(a,b)
s("  if (timberShip && laidDeck && S.lwl > 25) {\n    let bl = L * 0.17;","""  if (timberShip && laidDeck && S.lwl > 25 && S.skidBoat !== false) {
    /* r383: the length is a class figure, 0.17 of the waterline, held inside Steel's table of long-boats (19 to 32 ft) */
    const bl0 = Math.max(STEEL_LONG_BOATS[0][0] * 0.3048, Math.min(STEEL_LONG_BOATS[4][0] * 0.3048, L * 0.17));
    let bl = bl0;""")
a=t.index("    const boatSpec = {\n      loa: bl, lwl: bl * 0.94"); b=t.index("    /* ⚠ r382: AN OPEN BOAT IS SEEN FROM INSIDE.")
t=t[:a]+"    const K = longBoat(bl), boatSpec = K.spec;\n"+t[b:]
s("buildBoatInside(boatSpec, bm, pale, wood);","buildBoatInside(K, bm, pale, wood);")
a=t.index("    let seatY = deckAtU(u) + bl * 0.060, beamY = 0, beamH = 0;"); b=t.index("      /* the one pair of meshes in the fleet that carried no part tag (r99)")
t=t[:a]+"""    /* ── THE BOAT STANDS ON HER SKIDS AND THE SKIDS ON THE DECK (round 383). The seat was the deck's EDGE plus 0.060 of
       the boat's length, against a boat 0.075 deep: no camber, and a keel lower than the seat. The keel was 0.15 to 0.45 m
       under the planks on all fourteen hulls that carry her on deck, and the skids were sunk with it. Each skid's foot is
       now on the deck mesh at its own station and its own end, and the skids' tops are one level, the keel's. */
    const keelLow = boatSpec.draught + K.keelDeep, xB = (u - 0.5) * L, xD = q => (q - 0.5) * L + H.rake(q);
    const uDeck = x => { let a = 0, b = 1; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (xD(m) < x) a = m; else b = m; } return (a + b) / 2; };
    const skids = [-0.24, 0.24].map(d => {
      const uq = boomed ? u + d * bl / L : uDeck(xB + d * bl), half = boomed ? railHalfAtU(uq) : Math.min(K.beam * 0.55, Math.abs(deckEdge(S, H, uq)[2]) - 0.1);
      return { x: xB + d * bl, half, foot: boomed ? railAtU(uq) + capH : deckAtU(uq) + deckCamberAt(S, H, uq, half), crown: boomed ? railAtU(uq) + capH : deckAtU(uq) + deckCamberAt(S, H, uq, 0) };
    });
    const skidTop = Math.max(...skids.map(q => q.crown)) + (boomed ? Math.max(0.22, B * 0.018) : 0.18);
    bm.position.set(xB, skidTop + keelLow, 0);
    bm.userData.skidBoat = { u: +u.toFixed(4), lengthM: +bl.toFixed(3), moved: u !== 0.46 || bl !== bl0, overWaist: boomed, table: 'Steel long-boats' };
    group.add(tag(bm, 'boat', null, PARTS.boat.what + ` She is ${bl.toFixed(1)} m long and ${K.beam.toFixed(1)} m broad, with the breadth, depth, keel, ribs and thwarts Steel's table of 1805 gives a long-boat of that length.`
      + (S.year && (S.year < 1700 || S.year > 1860) ? ' The table is English and of another time; here it gives the class shape.' : '')));
    for (const q of skids) {        // two skids, each from its own foot up to the keel
      const sk = new THREE.Mesh(new THREE.BoxGeometry(B * 0.030 * (boomed ? 1.4 : 1), skidTop - q.foot, 2 * q.half), wood);
      sk.position.set(q.x, (skidTop + q.foot) / 2, 0); sk.userData.boatSkid = true;
      if (boomed) group.add(tag(sk, 'boat', 'Skid beam',
        'A beam laid across the waist from one rail to the other. The ship\\'s boat rides on two of them, over the deck where the jeer capstan is worked.'));
      else {
"""+t[b:]
s("""      group.add(tag(sk, 'boat', 'Boat skids'));
    }
""","""      group.add(tag(sk, 'boat', 'Boat skids')); }
    }
""")
# inside
a=t.index("function buildBoatInside(spec, bm, pale, wood) {"); b=t.index("/* ── A GUN'S SIZE IS ITS SHOT AND ITS LENGTH (round 382)")
t=t[:a]+"""/* ── A LONG-BOAT OF A GIVEN LENGTH (round 383) ───────────────────────────────────────────
 * Steel (1805; 1822 ed., leaves 599 and 601, Folios LVII and LVIII) tabulates the long-boats the Navy's yards built, 32, 30,
 * 26, 22 and 19 ft. Columns, inches except the first: length in FEET; breadth moulded; depth in midships, afore, abaft;
 * transom's breadth; keel sided, keel deep below the rabbet; stem afore the rabbet; floor-timbers sided; gunwale deep,
 * thick; main thwart broad, thick; after thwart thick. Between two rows a figure is linear in the length; a boat shorter than 19 ft
 * (one shortened to fit between two masts) is the 19 ft one reduced. Until r383 every boat was one class shape: L/B 3.4
 * (Steel's run from 2.7 to 3.4), depth 0.18 of the length (0.13 to 0.16) and the bow 0.9 m above the waist on any length. */
const STEEL_LONG_BOATS = [
  [19, 85, 34, 39, 40, 40, 3.75, 5, 5, 1.75, 2.25, 2, 10, 3, 2], [22, 90, 42, 50, 51, 45, 4.375, 5.5, 5.5, 2.5, 2.5, 2.75, 10, 3.25, 2.25],
  [26, 105, 44, 57, 58, 63, 4.75, 5.75, 6, 2.75, 3, 3.25, 11, 3.5, 2.5], [30, 111, 49, 64, 65, 68, 5, 6, 6.5, 3, 3.5, 3.75, 11, 3.75, 2.5],
  [32, 114, 51, 66, 67, 71, 5.5, 6.5, 7, 3, 3.75, 4, 12, 4, 2.5]];
function longBoat(bl) {
  const T = STEEL_LONG_BOATS, ft = bl / 0.3048, q = Math.max(19, Math.min(32, ft)), i = Math.max(0, Math.min(3, T.findIndex(r => r[0] > q) - 1 + (q >= 32 ? 5 : 0)));
  const w = (q - T[i][0]) / (T[i + 1][0] - T[i][0]), k = Math.min(1, ft / 19), [beam, mid, afore, abaft, trans, keelSided, keelDeep, stem, rib, gunD, gunT, thB, thT, afT] =
    T[i].slice(1).map((v, j) => (v + (T[i + 1][j + 1] - v) * w) * 0.0254 * k);
  return { beam, keelSided, keelDeep, stem, rib, gunD, gunT, thB, thT, afT, spec: {
    loa: bl, lwl: bl * 0.94, beam, draught: mid * 0.42, freeboard: mid * 0.58, sheerBow: afore - mid, sheerStern: abaft - mid,
    cm: 0.66, wlPower: 2.6, stemFineness: 0.06, sternFineness: (trans / beam - 0.305) / 0.76, transom: 0.20,
    forefoot: 0.22, run: 0.24, riseF: 0.55, riseA: 0.30, tumblehome: 0.0, stemRake: 0.06, sternRake: 0.02, strakes: 9, masts: [] } };
}
function buildBoatInside(K, bm, pale, wood) {
  const spec = K.spec, Hb = hullSurface(spec), L = spec.lwl, sp = (u, v) => surfacePoint(spec, Hb, u, v), V = p => new THREE.Vector3(...p);
  const yKeel = sp(0.5, 0)[1], side = (u, y, e) => { const q = sp(u, vAtY(spec, Hb, u, y)); return [q[0], y, e * Math.abs(q[2])]; };
  const add = (m, name) => { if (!m) return; m.name = name; bm.add(m); };
  const rail = [], ribs = [], N = 40, nr = Math.max(6, Math.round(L / 0.5)), rr = K.rib / 2, gr = (K.gunD + K.gunT) / 4;
  /* a point on the shell moved inward along its own normal. A rib on the mesh's edges moved athwartships only stood
     through the facets where the side turns under and where it closes to the stem (r382's specks). */
  const inner = (u, v, d) => {
    const p = V(sp(u, v)), a = V(sp(Math.min(1, u + 0.025), v)).sub(V(sp(u - 0.025, v))), c = V(sp(u, Math.min(1, v + 0.03))).sub(V(sp(u, Math.max(0, v - 0.03))));
    const s = Math.sign(p.z) || 1; p.z *= s; a.z *= s; c.z *= s;
    const n = a.cross(c).normalize(); if (n.z < 0) n.negate();
    p.addScaledVector(n, -d); p.z = Math.max(0, p.z); return p;
  };
  for (const e of [-1, 1]) {
    const g = k => { const p = inner(Math.max(0.001, k / N), 1, 0); return p.setZ(e * Math.max(0, p.z - gr * 0.6)); };
    for (let k = 0; k < N; k++) rail.push([g(k), g(k + 1)]);
    if (e > 0) { const q = g(N); rail.push([q, q.clone().setZ(-q.z)]); }
    for (let k = 1; k < nr; k++) { /* along the shell mesh's own edges (40 by 14): between them a facet's chord lies inside the surface */
      const u = Math.round(40 * (0.06 + 0.9 * k / nr)) / 40, at = j => { const p = inner(u, j / 14, rr * 1.5 + 0.012); p.z *= e; return p; };
      for (let j = 2; j < 13; j++) ribs.push([at(j), at(j + 1)]); }
  }
  add(ropeMesh(rail, gr, wood), 'boat-gunwale'); add(ropeMesh(ribs, rr, wood), 'boat-ribs');
  const box = [], nT = Math.max(3, Math.round(L * 0.62 / 1.0)), nMain = Math.round((nT - 1) * 0.4);
  for (let k = 0; k < nT; k++) {
    const u = 0.20 + 0.62 * k / (nT - 1), yS = Hb.sheer(u), y = yS - 0.25 * (yS - yKeel), c = side(u, y, 1), tb = k === nMain ? K.thB : K.thB * 0.83, tt = k === nMain ? K.thT : K.afT;
    const half = Math.min(...[-1, 1].map(d => side(u + d * tb / 2 / L, y - tt, 1)[2]));
    const q = new THREE.BoxGeometry(tb, tt, 2 * half - 0.04); q.translate(c[0], y - tt / 2, 0); box.push(q);
  }
  for (const q of box) add(new THREE.Mesh(q, wood), 'boat-thwart');
  /* stem, keel and sternpost: one timber along the shell's profile, outside it */
  {
    const path = [], dp = [], P = (u, v, d) => { const q = sp(u, v); path.push(new THREE.Vector2(q[0], q[1])); dp.push(d); };
    for (let j = 14; j > 0; j--) P(0, j / 14, K.stem);
    for (let k = 0; k <= 40; k++) P(k / 40, 0, K.keelDeep);
    for (let j = 1; j <= 14; j++) P(1, j / 14, K.keelDeep * 0.8);
    const pos = [], idx = [], h = K.keelSided / 2, n = path.length;
    path.forEach((p, k) => { const a = path[Math.max(0, k - 1)], b = path[Math.min(n - 1, k + 1)], d = new THREE.Vector2(b.x - a.x, b.y - a.y).normalize();
      const ox = d.y, oy = -d.x;                              // outboard: down the stem, aft along the keel and up the post, the outside is on the right
      for (const [o, z] of [[-0.02, -h], [-0.02, h], [dp[k], h], [dp[k], -h]]) pos.push(p.x + ox * o, p.y + oy * o, z);
      if (k) for (let j = 0; j < 4; j++) { const q = 4 * k - 4 + j, c = 4 * k - 4 + (j + 1) % 4; idx.push(q, c, q + 4, c, c + 4, q + 4); } });
    idx.push(0, 2, 1, 0, 3, 2); const e = 4 * n - 4; idx.push(e, e + 1, e + 2, e, e + 2, e + 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, wood); add(m, 'boat-keel');
  }
"""+t[t.index("  /* the bottom boards: a flat strip 0.18 of the depth over the keel"):]
s("""'Stowed on the beams amidships. It is the tender, the anchor-laying boat, '
                  + 'the water carrier — and the only thing between the crew and the sea if the '
                  + 'ship is lost. Bligh sailed one 6,700 km after the Bounty mutiny.' },""","""'Stowed on skids amidships. It carried men, stores and water between ship and '
                  + 'shore, and it was used to lay out and weigh anchors. Bligh sailed the Bounty\\'s '
                  + 'launch 6,700 km to Timor after the mutiny of 1789.' },""")
open(R+'web/js/hull.js','w').write(t)
