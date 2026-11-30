import sys
R='/Users/augustgweon/Ships/'; P=R+'web/js/hull.js'
t=open(R+'build/staging/r382/hull.before.js').read()
def s(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a); t=t.replace(a,b)
# ── sizes
s("""/* ── THE GUNS, RUN OUT ──""","""/* ── A GUN'S SIZE IS ITS SHOT AND ITS LENGTH (round 382) ────────────────────────────────
 * Until r382 every tier of every hull had one gun, 0.19 of the beam long and 0.017 of it in the breech's radius: a
 * 25-pounder 9 ft 1 in long on all three of the 74's decks. hull.guns records each deck's piece: { lb, lenM }. Muller
 * (1768) gives the rest: a 9 lb ball is 4 in across and a ball's weight goes as the cube of its diameter; the bore is
 * 21/20 of the shot; Armstrong's metal at the vent is 16/14 of the bore (gunBarrelProfile). Without the record the
 * class figures stand. */
function gunSize(G, B, k) {
  if (G && G.lb > 0 && G.lenM > 0)
    return { len: G.lenM, r: 0.1016 * Math.cbrt(G.lb / 9) * 1.05 * (0.5 + GUN_BARREL.t.vent / 14), lb: G.lb, from: 'record' };
  return { len: B * 0.19 * k, r: B * 0.017 * k, lb: null, from: 'class' };
}
/* the deck mesh's height over the deck's edge at half-breadth z: buildDeckGeometry's camber, its eight strips */
function deckCamberAt(S, H, u, z) {
  const b = Math.abs(deckEdge(S, H, u)[2]), a = Math.max(0, Math.min(8, 4 * (1 - z / b))), j = Math.min(7, Math.floor(a));
  const c = i => Math.sin(i * Math.PI / 8) * b * 0.035;
  return c(j) + (c(j + 1) - c(j)) * (a - j);
}

/* ── THE GUNS, RUN OUT ──""")
s("  const len = S.beam * 0.19, r = S.beam * 0.017;\n  /* r360","  const sizes = (S.guns && S.guns.tiers) || [], gear = [];\n  /* r360")
s("const rows = tierPortRows(S), house = gunHousing(len, r), stations = tierPortStations(S);","const rows = tierPortRows(S), stations = tierPortStations(S);")
s("    if (!tier) continue;\n    const row = rows[d]","    if (!tier) continue;\n    const { len, r, lb, from } = gunSize(sizes[d], S.beam, 1), house = gunHousing(len, r);\n    const row = rows[d]")
s("station: st ? 'record' : 'class' };\n","station: st ? 'record' : 'class', lb, size: from };\n")
s("          cg.add(gunCarriage(q[0], H.deck(u), yA, Math.abs(q[2]), sgn, len, r, cMat));\n","""          /* r382: the trucks stand on the CAMBERED deck; the carriage was built on a level through the deck's edge, and
             the 74's hind trucks stood 10 cm in her planking */
          const zF = Math.abs(q[2]);
          /* the deck is read at its own station: the stem and the stern rake, so the deck under a gun is not the deck of
             the station its port stands on */
          let ud = u; for (let i = 0; i < 4; i++) ud += (q[0] - deckEdge(S, H, ud)[0]) / S.lwl;
          const yD = H.deck(ud), rise = (k, dx = 0) => H.deck(ud + dx / S.lwl) - yD + deckCamberAt(S, H, ud + dx / S.lwl, zF - k);
          const car = gunCarriage(q[0], yD, yA, zF, sgn, len, r, cMat, rise);
          cg.add(car);
          if (st) gear.push({ car, rise, lb, wM: S.tierPorts[d].wM, sill, side: (dx, y) => { let uu = u + dx / S.lwl, w;
            for (let i = 0; i < 8; i++) { w = surfacePoint(S, H, uu, 0.62 + 0.38 * Math.min(1, y / H.sheer(uu))); uu += (q[0] + dx - w[0]) / S.lwl; } return [w[0], Math.abs(w[2])]; } });
""")
s("  if (cg.children.length) group.add(tag(cg, 'gunCarriage'));\n}\n","""  if (cg.children.length) group.add(tag(cg, 'gunCarriage'));
  buildGunGear(group, gear, mats);
}
""")
s("function buildGuns(S, group, mat) {\n","function buildGuns(S, group, mats) {\n  const mat = mats.iron || mats.woodDark;\n")
s("    buildGuns(S, group, mats.iron || mats.woodDark);","    buildGuns(S, group, mats);")
# ── island guns
s("buildIslands(S, group, hullMat, mats.iron || mats.woodDark);","buildIslands(S, group, hullMat, mats);")
s("function buildIslands(S, group, hullMat, gunMat) {\n","function buildIslands(S, group, hullMat, mats) {\n  const gunMat = mats.iron || mats.woodDark;\n")
s("const gg = new THREE.Group(), len = B * 0.19 * 0.75, r = B * 0.017 * 0.75;\n","const gg = new THREE.Group(), { len, r, lb, from } = gunSize(S.guns && S.guns.islands, B, 0.75), gear = [];\n")
s("bar.userData.islandGun = { u: q.u, lenM: len, laid","bar.userData.islandGun = { u: q.u, lenM: len, lb, size: from, laid")
s("        cg.add(gunCarriage(xAt(q.u), iDeck(q.u), ya, q.half, sgn, len, r, cMat));\n","""        const car = gunCarriage(xAt(q.u), iDeck(q.u), ya, q.half, sgn, len, r, cMat);
        cg.add(car);
        gear.push({ car, rise: (k, dx = 0) => iDeck(q.u + dx / L) - iDeck(q.u), lb, wM: isl.ports.wM, sill: q.sill, side: dx => [xAt(q.u) + dx, halfAt(q.u + dx / L)] });
""")
s("      group.add(tag(cg, 'gunCarriage'));\n    }\n","      group.add(tag(cg, 'gunCarriage'));\n      buildGunGear(group, gear, mats);\n    }\n")
s("""         quarterdeck gun is a lighter piece), pointing out through the barricade's face at the
""","""         quarterdeck gun is a lighter piece; hull.guns.islands gives its own, r382), pointing out through the barricade's face at the
""")
# ── carriage on the camber
s("function gunCarriage(x, yDeck, yAxis, zFace, sgn, len, r, mat) {","function gunCarriage(x, yDeck, yAxis, zFace, sgn, len, r, mat, riseAt = () => 0) {")
s("  let RF = yTop - hF0 - yDeck, hF = hF0;\n  if (RF < RFmin) { RF = RFmin; hF = yTop - yDeck - RF; }\n  const hR = hF / 2, RH = RF * 3.5 / 4;\n",
"""  /* r382: riseAt(s) is the deck over yDeck, s inboard of the face. The fore trucks stand on it at their axle, the hind at
     theirs; the deck's round-up lifts the hind ones, which is room Muller's smaller hind trucks leave. The fore axle's
     station depends on the truck's own radius by way of nothing but sF, so its rise is read at the trunnion hole's fore side. */
  const riseF = riseAt(sT - 0.5 * c), riseH = riseAt(sD);
  let RF = yTop - hF0 - yDeck - riseF, hF = hF0;
  if (RF < RFmin) { RF = RFmin; hF = yTop - yDeck - riseF - RF; }
  const hR = hF / 2, RH = RF * 3.5 / 4;
""")
s("// the side pieces' underside, over the deck (= RF)","// the side pieces' underside, over the deck's edge (= RF + riseF)")
s("const hindTop = y0 + 0.625 * D, hindBot = RH - 0.625 * D;","const hindTop = y0 + 0.625 * D, hindBot = riseH + RH - 0.625 * D;")
s("  for (const [R, sA] of [[RF, sAF], [RH, sAH]]) {","  for (const [R, sA, up] of [[RF, sAF, riseF], [RH, sAH, riseH]]) {")
s("put(arm, 0, R, sA);","put(arm, 0, R + up, sA);")
s("put(t, side * (half(sA) + wC + 0.012 + wC / 2), R, sA);","put(t, side * (half(sA) + wC + 0.012 + wC / 2), R + up, sA);")
s("  m.userData.carriage = { x, sgn, yDeck, yAxis, zFace, sF, sR, sT,\n","""  m.userData.carriage = { x, sgn, yDeck, yAxis, zFace, sF, sR, sT,
    sAF, sAH, sMid, len, wC, c, y0, hF, RF, RH, riseF, riseH, outFore: half(sMid) + wC, outHind: half(sAH) + wC, truckOut: armOut(sAF),
""")
s("/* ── PORTS IN AN ISLAND'S BARRICADE (round 359) ──","""/* ── THE GUN'S BREECHING AND TACKLES (round 382) ─────────────────────────────────────────
 * Steel (Elements and Practice of Rigging, 1794, GUN-TACKLES): the breeching "passes over the pomiglion, or cascabel, of
 * the gun, and through ring-bolts in each side of the carriage, and is clinched to large ring-bolts in the side of the
 * ship, on each side of the port"; the gun-tackle "has a single block that hooks to the eye-bolts in the sides of the
 * carriage, and a single or double block, for 32-pounders, that hooks to other ring-bolts by the sides of the ports".
 * Falconer (1769, BREECHING): "of sufficient length to let the muzzle of the cannon come within the ship's side to be
 * charged." So the breeching is as long as it is with the gun run in until its muzzle is at the side, and run out the
 * slack lies in a bight on the deck: the bight is solved until the rope is that length. Steel's exercise (vol. 2): the
 * falls "laid along-side the carriages in neat fakes", and the tackles hooked to the upper bolts of the carriage.
 * CLASS figures: the ropes' diameters (the breeching a third of the bore, the tackle 2.2 cm), the bolts' places within a
 * few centimetres, the blocks (0.22 m), four fakes 0.7 m long. FINE only, like the rest of the gear. */
function buildGunGear(group, list, mats) {
  if (!list.length) return;
  const V = (a, b, c) => new THREE.Vector3(a, b, c), breech = [], fall = [], iron = [], blocks = [], caps = [], read = [];
  const ball = new THREE.SphereGeometry(1, 8, 6), up = V(0, 1, 0), M = new THREE.Matrix4();
  for (const { car, rise, lb, wM, sill, side } of list) {
    const K = car.userData.carriage, rb = K.c / 6, rt = 0.011, R = { x: K.x, sgn: K.sgn };
    const at = (dx, y, s) => V(K.x + dx, K.yDeck + y, K.sgn * (K.zFace - s));
    const onSide = (dx, y) => { const [x, z] = side(dx, y), m = Math.abs(side(dx + 0.1, y)[1] - z) / 0.1; return V(x, y, K.sgn * (z - 0.03 * (1 + m))); };
    /* toward the bow and the stern the side runs in: no point on the deck stands nearer than 0.14 m to it */
    const dA = wM / 2 + 0.34, zA = [-1, 1].map(e => side(e * dA, sill - 0.12)[1]);
    const deck = (dx, s0, r) => { const s = Math.max(s0, (K.zFace - zA[dx > 0 ? 1 : 0]) * Math.abs(dx) / dA + 0.14); return at(dx, rise(s, dx) + r, s); };
    const ring = (p, rr, n) => { const a = V(1, 0, 0), b = V(0, 1, 0); for (let i = 0; i < n; i++) { const q = j => p.clone().addScaledVector(a, rr * Math.cos(j * 2 * Math.PI / n)).addScaledVector(b, rr * Math.sin(j * 2 * Math.PI / n)); iron.push([q(i), q(i + 1)]); } };
    for (const e of [-1, 1]) {
      /* the breeching: round the neck of the button, along the side piece to its ring-bolt, to the ring-bolt in the side */
      const A = onSide(e * (wM / 2 + 0.34), sill - 0.12), C = at(e * (K.outFore + 0.03 + rb), K.y0 + 0.5 * K.hF, K.sMid);
      const N = at(e * (0.375 * K.c + rb), K.yAxis - K.yDeck, K.sAH + 1.02 * K.c), N0 = at(0, K.yAxis - K.yDeck, K.sAH + 1.02 * K.c + 0.375 * K.c * 0 + rb);
      const W = at(e * (K.outHind + 0.02 + rb), K.y0 + 0.74 * K.hF, K.sAH + 0.4 * K.c);
      const in1 = K.len / 3;                                        // run in until the muzzle is at the side
      const taut = A.distanceTo(V(C.x, C.y, C.z - K.sgn * in1));
      const pts = g => new THREE.CatmullRomCurve3([A, deck(e * (wM / 2 + 0.36 + 0.3 * g), 0.30, rb), deck(e * (K.truckOut + 0.12 + g), (0.30 + K.sMid) / 2, rb),
        deck(e * (K.truckOut + 0.12 + 0.3 * g), K.sMid, rb), C], false, 'centripetal').getPoints(16);
      const run = P => P.slice(1).reduce((q, p, i) => q + p.distanceTo(P[i]), 0);
      let g0 = 0, g1 = 1.2; for (let i = 0; i < 20; i++) { const m = (g0 + g1) / 2; if (run(pts(m)) < taut) g0 = m; else g1 = m; }
      /* a spline dips under its own knots: no point of the bight lies in the deck */
      let P = pts((g0 + g1) / 2);
      for (const p of P) { const s = K.zFace - K.sgn * p.z; p.y = Math.max(p.y, K.yDeck + rise(s, p.x - K.x) + rb); }
      /* where the side runs in toward the bow the rope is shorter than its shortest bight: it hangs, between the bight and the straight */
      if (run(P) > taut * 1.01) { const P0 = P; let h0 = 0, h1 = 1; for (let i = 0; i < 20; i++) { const h = (h0 + h1) / 2; P = P0.map((p, j) => p.clone().lerp(A.clone().lerp(C, j / (P0.length - 1)), h)); if (run(P) > taut) h0 = h; else h1 = h; } }
      for (let i = 0; i + 1 < P.length; i++) breech.push([P[i], P[i + 1]]);
      breech.push([C, W], [W, N], [N, N0]);
      ring(A, 0.06, 8); ring(C, 0.05, 8); iron.push([A, onSide(e * (wM / 2 + 0.34), sill - 0.12).setZ(A.z + K.sgn * 0.03)], [C, at(e * (K.outFore - 0.02), K.y0 + 0.5 * K.hF, K.sMid)]);
      R[e > 0 ? 'breechP' : 'breechN'] = { drawn: +run(P).toFixed(3), taut: +taut.toFixed(3) };
      /* the tackle: from the upper eye-bolt, over the hind truck and under the step above it, to the ring by the port */
      const sE = K.sMid + 0.62 * (K.sR - K.sMid), yE = (K.riseH + 2 * K.RH + K.y0 + 0.625 * K.hF) / 2;
      const E = at(e * (K.outHind + 0.03), yE, sE), T = onSide(e * (wM / 2 + 0.18), sill - 0.04);
      iron.push([E, at(e * (K.outHind - 0.03), yE, sE)]); ring(T, 0.05, 8); iron.push([T, T.clone().setZ(T.z + K.sgn * 0.03)]);
      const d = T.clone().sub(E), D = d.length(); d.divideScalar(D);
      const n = V(0, 1, 0).addScaledVector(d, -d.y).normalize(), b1 = E.clone().addScaledVector(d, 0.20), b2 = T.clone().addScaledVector(d, -0.18);
      for (const b of [b1, b2]) { const g = ball.clone(); g.applyMatrix4(M.makeScale(0.035, 0.11, 0.06)); g.applyMatrix4(M.makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d))); g.translate(b.x, b.y, b.z); blocks.push(g); }
      iron.push([E, b1], [T, b2]);
      const parts = lb >= 32 ? 3 : 2;
      for (let i = 0; i < parts; i++) { const o = (i - (parts - 1) / 2) * 0.05; fall.push([b1.clone().addScaledVector(n, o), b2.clone().addScaledVector(n, o)]); }
      /* the hauling part, from the side's block down to the deck abreast of the hind truck, and its fakes there */
      const dF = K.truckOut + 0.12, sA = K.sMid + 0.22, sB = sA + 0.7;
      let p = deck(e * dF, sA, rt); fall.push([b2, p]);
      for (let i = 0; i < 4; i++) { const q = deck(e * (dF + 0.055 * i), i % 2 ? sA : sB, rt), w = deck(e * (dF + 0.055 * (i + 1)), i % 2 ? sA : sB, rt); fall.push([p, q], [q, w]); p = w; }
      /* the cap-square over the trunnion (Falconer's a): an iron strap across the side piece's top */
      const cp = new THREE.CylinderGeometry(0.5 * K.c + 0.018, 0.5 * K.c + 0.018, 0.5 * K.wC, 8, 1, false, 0, Math.PI);
      cp.applyMatrix4(M.makeRotationZ(Math.PI / 2)); const cq = at(e * (K.outFore - K.wC * 0.55), K.yAxis - K.yDeck, K.sT); cp.translate(cq.x, cq.y, cq.z); caps.push(cp);
    }
    read.push(R);
  }
  const g = new THREE.Group(), ironM = mats.iron || mats.woodDark, hemp = mats.ropeSolid || mats.spar;
  const merge = (L, mat) => { const pos = [], nor = []; for (const q0 of L) { const q = q0.toNonIndexed(); for (const v of q.attributes.position.array) pos.push(v); for (const v of q.attributes.normal.array) nor.push(v); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return new THREE.Mesh(q, mat); };
  const add = (m, name) => { m.name = name; g.add(m); };
  list.forEach(({ car }, i) => { car.userData.gear = read[i]; });
  const rb = list[0].car.userData.carriage.c / 6;
  add(ropeMesh(breech, rb, hemp), 'gun-breechings'); add(ropeMesh(fall, 0.011, hemp), 'gun-tackles');
  add(ropeMesh(iron, 0.011, ironM), 'gun-bolts'); add(merge(blocks, mats.spar), 'gun-blocks'); add(merge(caps, ironM), 'cap-squares');
  group.add(tag(g, 'gunGear'));
}

/* ── PORTS IN AN ISLAND'S BARRICADE (round 359) ──""")
s("  islandGun: { stage: 3, name: 'Quarterdeck guns',","""  gunGear: { stage: 3, name: 'Breechings and gun tackles',
    what: 'The ropes that hold a gun at its port. The breeching passes round the button at the gun\\'s breech, through a ring on each side of the carriage, and is clinched to a ring-bolt in the ship\\'s side on each side of the port (Steel, 1794). It stops the recoil. It is long enough for the muzzle to come just inside the side, where the gun is loaded, so with the gun run out the slack lies on the deck. The tackles haul the gun out: one block hooks to the carriage, the other to the side, and the end of each rope is laid on the deck beside the carriage in fakes. Steel gives no sizes for these ropes; the model\\'s are assumed.' },
  islandGun: { stage: 3, name: 'Quarterdeck guns',""")
s("                  + 'The breeching and tackles that held a gun in its port are not drawn.' },","                  + 'Each truck stands on the deck under it, which rises toward the middle of the ship.' },")
# the housed figure in the card: recomputed below
s("port, so it cannot push the port lid open when the ship rolls. That puts each axis 0.84 m over '","port, so it cannot push the port lid open when the ship rolls. That puts each axis @AXIS@ m over '")
s("              what: 'A 32-pounder is three metres long and weighs 2.7 tonnes; run out, a third '\n                  + 'of the barrel stands outside the ship. They cannot be aimed — only the ship '\n                  + 'can — which is the whole reason fleets learned to fight in line. And they '\n                  + 'are why she fights on one tack at a time: the lee ports must stay shut or '\n                  + 'she floods through them. Each barrel",
  "              what: 'An iron 32-pounder for sea service was 9 ft 6 in (2.9 m) long and weighed 2.7 tonnes; an 18-pounder was '\n                  + '9 ft long and weighed 2.1 tonnes; a 9-pounder was 8 ft 5 in long and weighed 1.2 tonnes (Falconer, 1769, from a '\n                  + 'measurement of 1753). Falconer gives a 74 all three: 32-pounders on the lower deck, 18-pounders on the upper '\n                  + 'and 9-pounders on the quarterdeck. Run out, a third of the barrel stands outside the ship. Each barrel")
s("    const bm = new THREE.Mesh(buildHullGeometry(boatSpec, 40, 14), pale);\n","""    /* ⚠ r382: AN OPEN BOAT IS SEEN FROM INSIDE. The boat was a hull shell drawn on its outer face only, with nothing in
       it: from above, every skid boat in the fleet was one curved plank with the deck showing through. */
    const shellM = pale.clone(); shellM.side = THREE.DoubleSide;
    const bm = new THREE.Mesh(buildHullGeometry(boatSpec, 40, 14), shellM);
    buildBoatInside(boatSpec, bm, pale, wood);
""")
s("function buildGunGear(group, list, mats) {","""function buildGunGear(group, list, mats) {""")
s("/* ── A GUN'S SIZE IS ITS SHOT AND ITS LENGTH (round 382)","""/* ── THE INSIDE OF AN OPEN BOAT (round 382) ──────────────────────────────────────────────
 * Falconer (1769, BOAT, pl. III fig. 2) marks the rowers' thwarts in a boat's plan. Ribs, gunwale and transom rail, thwarts and bottom boards, all laid off the boat's
 * own surface. CLASS figures: thwarts a metre apart, 0.23 m broad and a quarter of the depth under the gunwale; ribs at
 * half a metre. Every part is a child of the shell's mesh, so it moves with the boat. */
function buildBoatInside(spec, bm, pale, wood) {
  const Hb = hullSurface(spec), L = spec.lwl, sp = (u, v) => surfacePoint(spec, Hb, u, v), V = p => new THREE.Vector3(...p);
  const yKeel = sp(0.5, 0)[1], side = (u, y, e) => { const q = sp(u, vAtY(spec, Hb, u, y)); return [q[0], y, e * Math.abs(q[2])]; };
  const add = (m, name) => { if (!m) return; m.name = name; bm.add(m); };
  const rail = [], ribs = [], N = 24, nr = Math.max(6, Math.round(L / 0.5));
  for (const e of [-1, 1]) {
    const g = k => { const q = sp(k / N, 1); return V([q[0], q[1], e * Math.abs(q[2])]); };
    for (let k = 0; k < N; k++) rail.push([g(k), g(k + 1)]);
    if (e > 0) { const q = g(N); rail.push([q, q.clone().setZ(-q.z)]); }
    for (let k = 1; k < nr; k++) { /* along the shell mesh's own edges (40 by 14): between them a facet's chord lies inside the surface */
      const u = Math.round(40 * (0.06 + 0.9 * k / nr)) / 40, at = j => { const q = sp(u, j / 14); return V([q[0], q[1] + 0.03, e * Math.max(0, Math.abs(q[2]) - 0.046)]); };
      for (let j = 2; j < 14; j++) ribs.push([at(j), at(j + 1)]); }
  }
  add(ropeMesh(rail, Math.max(0.028, L * 0.0042), wood), 'boat-gunwale'); add(ropeMesh(ribs, 0.016, wood), 'boat-ribs');
  const box = [], nT = Math.max(3, Math.round(L * 0.62 / 1.0));
  for (let k = 0; k < nT; k++) {
    const u = 0.20 + 0.62 * k / (nT - 1), yS = Hb.sheer(u), y = yS - 0.25 * (yS - yKeel), c = side(u, y, 1);
    const half = Math.min(...[-1, 1].map(d => side(u + d * 0.115 / L, y - 0.04, 1)[2]));
    const q = new THREE.BoxGeometry(0.23, 0.04, 2 * half - 0.04); q.translate(c[0], y - 0.02, 0); box.push(q);
  }
  for (const q of box) add(new THREE.Mesh(q, wood), 'boat-thwart');
  /* the bottom boards: a flat strip 0.18 of the depth over the keel, as wide as the boat is there */
  const pos = [], idx = [], n = 16;
  for (let k = 0; k <= n; k++) { const u = 0.16 + 0.70 * k / n, y = yKeel + 0.22 * (Hb.sheer(u) - yKeel), q = side(u, y, 1); const b = q[2] * 0.90; pos.push(q[0], y, -b, q[0], y, b, q[0], y - 0.02, b, q[0], y - 0.02, -b);
    if (k) for (let j = 0; j < 4; j++) { const a = 4 * k - 4 + j, c = 4 * k - 4 + (j + 1) % 4; idx.push(a, c, a + 4, c, c + 4, a + 4); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  add(new THREE.Mesh(g, wood), 'boat-bottom-boards');
}

/* ── A GUN'S SIZE IS ITS SHOT AND ITS LENGTH (round 382)""")
axis=sys.argv[1] if len(sys.argv)>1 else '0.84'
t=t.replace('@AXIS@',axis)
open(P,'w').write(t)
