p='/Users/augustgweon/Ships/build/staging/r382/scripts/r382_edit.py'; t=open(p).read()
a="axis=sys.argv[1]"
assert t.count(a)==1
t=t.replace(a,'''s("    const bm = new THREE.Mesh(buildHullGeometry(boatSpec, 40, 14), pale);\\n","""    /* ⚠ r382: AN OPEN BOAT IS SEEN FROM INSIDE. The boat was a hull shell drawn on its outer face only, with nothing in
       it: from above, every skid boat in the fleet was one curved plank with the deck showing through. */
    const shellM = pale.clone(); shellM.side = THREE.DoubleSide;
    const bm = new THREE.Mesh(buildHullGeometry(boatSpec, 40, 14), shellM);
    buildBoatInside(boatSpec, bm, pale, wood);
""")
s("function buildGunGear(group, list, mats) {","""function buildGunGear(group, list, mats) {""")
s("/* ── A GUN'S SIZE IS ITS SHOT AND ITS LENGTH (round 382)","""/* ── THE INSIDE OF AN OPEN BOAT (round 382) ──────────────────────────────────────────────
 * Falconer (1769, BOAT): a boat's parts are its timbers, its thwarts ("the seats or benches whereon the rowers sit"),
 * its gunwale and its bottom boards. Ribs, gunwale and transom rail, thwarts and bottom boards, all laid off the boat's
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
    for (let k = 1; k < nr; k++) { const u = 0.06 + 0.9 * k / nr, at = v => { const q = sp(u, v); return V([q[0], q[1] + 0.01, e * Math.max(0, Math.abs(q[2]) - 0.018)]); };
      for (let j = 0; j < 6; j++) ribs.push([at(0.12 + 0.145 * j), at(0.12 + 0.145 * (j + 1))]); }
  }
  add(ropeMesh(rail, Math.max(0.028, L * 0.0042), wood), 'boat-gunwale'); add(ropeMesh(ribs, 0.016, wood), 'boat-ribs');
  const box = [], nT = Math.max(3, Math.round(L * 0.62 / 1.0));
  for (let k = 0; k < nT; k++) {
    const u = 0.20 + 0.62 * k / (nT - 1), yS = Hb.sheer(u), y = yS - 0.25 * (yS - yKeel), c = side(u, y, 1);
    const half = Math.min(...[-1, 1].map(d => side(u + d * 0.115 / L, y - 0.04, 1)[2]));
    const q = new THREE.BoxGeometry(0.23, 0.04, 2 * half); q.translate(c[0], y - 0.02, 0); box.push(q);
  }
  for (const q of box) add(new THREE.Mesh(q, wood), 'boat-thwart');
  /* the bottom boards: a flat strip 0.18 of the depth over the keel, as wide as the boat is there */
  const pos = [], idx = [], n = 16;
  for (let k = 0; k <= n; k++) { const u = 0.16 + 0.70 * k / n, y = yKeel + 0.22 * (Hb.sheer(u) - yKeel), q = side(u, y, 1); pos.push(q[0], y, -q[2] * 0.96, q[0], y, q[2] * 0.96);
    if (k) { const a = 2 * k - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  add(new THREE.Mesh(g, wood), 'boat-bottom-boards');
}

/* ── A GUN'S SIZE IS ITS SHOT AND ITS LENGTH (round 382)""")
axis=sys.argv[1]''')
open(p,'w').write(t)
