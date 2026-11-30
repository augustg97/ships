R='/Users/augustgweon/Ships/'; B=R+'build/staging/r384/'
t=open(B+'hull.head.js').read()
def s(a,b,n=1):
    global t
    assert t.count(a)==n,(t.count(a),a[:90]); t=t.replace(a,b)
# 1. the old grating block leaves buildFittings
a=t.index("  const hatchVoid = new THREE.MeshStandardMaterial({ color: 0x0b0906, roughness: 1.0 });")
b=t.index("  /* ── THE MEDIEVAL SPILL, FROM THE RECORD (r212):")
head=t.index("  /* ── HATCH GRATINGS: a lattice, because that is what they are")
old=t[head:b]
t=t[:head]+"  /* the hatches are cut after every other part is built (r384): seatHatches */\n\n"+t[b:]
lattice=old[old.index("  /* ── A GRATING IS A HALVING JOINT"):old.index("  const hatchVoid")]
# 2. the boat is seated after the hatches are cut, so that its skids can span them
a=t.index("    const skidTop = Math.max(...skids.map(q => q.crown)) + (boomed"); b=t.index("    bm.userData.skidBoat = { u: +u.toFixed(4)")
t=t[:a]+"    bm.position.set(xB, 0, 0);\n"+t[b:]
a=t.index("    for (const q of skids) {        // two skids, each from its own foot up to the keel"); b=t.index("  /* ── QUARTER BOATS IN RADIAL DAVITS")
t=t[:a]+"    bm.userData.boatSeat = { skids, boomed, keelLow, xB, bl, uDeck }; seatBoat(S, H, group, mats, []);\n  }\n\n"+t[b:]
# 3. the hatches
s("function seatClassCapstans(S, group, mats) {", r'''
/* ── THE HATCHWAYS (round 384) ──────────────────────────────────────────────────────────────
   Until r384 every timber hull had three gratings at u 0.30, 0.50 and 0.70, each 0.055 of her length by 0.425 of her
   breadth, placed without asking what else stood there. Wyoming and the treasure ship had masts through them, eight hulls
   a boat or its skids in one, Endurance her funnel, the galleys their benches. Each was also one level board on a deck
   that sheers: the fluyt's stood 0.21 m over her deck at one end and 0.15 m under it at the other.
   SIZES. Steel (1805), Folio XXI, "Hatchways": the main hatchway fore and aft and thwartships, the fore and the after, for
   each rate, and Folio I for that rate's breadth extreme. A hull without a record takes the merchant column nearest her
   breadth, interpolated; under the schooner's 20 ft 6 in the figures shrink with the breadth. A ship of after 1850 keeps
   the class length (0.055 of the waterline) in Steel's proportion, 5 ft 4 in to 7 ft 4 in: cargo hatches had grown by
   then and no source on disk gives hers.
   COAMINGS. Folio XXXIV, upper deck: 1 ft 0 in to 1 ft 2 in over the deck on the packet, the brig and the sloop, 4 in thick.
   STATIONS. hull.hatchways gives them from the masts, as Steel does. Without it the three class stations stand, and each
   hatch moves along the middle line to the nearest place where nothing stands in it. Where there is none, it is not cut,
   and group.userData.hatchUnseated says what is in the way. */
const STEEL_HATCHES = [ // breadth extreme, then main, fore and after: [fore and aft, thwartships], feet
  [20.5, [5.5, 4.667], [4.167, 4], [2.833, 4]], [25, [5.5, 4.667], [4.167, 4], [2.833, 4]],
  [27.5, [7.333, 5.333], [4.5, 4.333], [4.5, 4.333]], [32, [7.333, 5.333], [4.5, 4.333], [4.5, 4.333]],
  [36, [7, 5.5], [4.5, 4.333], [4.5, 4.333]], [42, [7, 5.5], [4.5, 4.333], [4.5, 4.333]]];
const FT = 0.3048;
function hatchClass(S) {
  const T = STEEL_HATCHES, bf = S.beam / FT, k = Math.min(1, bf / T[0][0]);
  let i = 0; while (i < T.length - 2 && bf > T[i + 1][0]) i++;
  const f = Math.max(0, Math.min(1, (bf - T[i][0]) / (T[i + 1][0] - T[i][0])));
  const g = c => [0, 1].map(j => (T[i][c][j] + (T[i + 1][c][j] - T[i][c][j]) * f) * FT * k);
  const R = S.hatchways || {}, bar = R.barM || [0.0635, 0.0635], C = R.coamingM;
  const K = { bar: bar[0], open: bar[1], k, coamH: C ? C.above : 0.33 * k, coamT: C ? C.thick : 0.11 * k, headT: C ? C.headLedge : 0.09 * k };
  const l = S.lwl * 0.055, late = S.year > 1850 || R.count;
  return { K, main: late ? [l, l * 0.727] : g(1), fore: late ? [l, l * 0.727] : g(2), after: late ? [l, l * 0.727] : g(3) };
}
/* the hatches whose stations the record gives from the masts: [{ name, x, l, w, K }], x the middle */
function hatchRows(S, H) {
  const R = S.hatchways; if (!R || !R.list) return [];
  const K = hatchClass(S).K, mx = S.masts.map(m => (m.at - 0.5) * S.lwl + H.rake(m.at)).sort((a, b) => a - b);
  return R.list.map(r => {
    const x0 = r.foreAbaftForeM != null ? mx[0] + r.foreAbaftForeM : r.foreAbaftMainM != null ? mx[1] + r.foreAbaftMainM : mx[1] - r.aftAforeMainM - r.lenM;
    let x = x0 + r.lenM / 2;
    /* r345: a hatch is not under a capstan. It moves along the deck until its coaming is 0.3 m clear of the drumhead */
    for (const c of capstanStations(S)) if (!c.classStation) {
      const cx = (c.u - 0.5) * S.lwl, d = r.lenM / 2 + K.headT + c.D / 2 + 0.3;
      if (Math.abs(x - cx) < d) x = cx + (x >= cx ? 1 : -1) * (d + 0.02); }
    return { name: r.name, x, l: r.lenM, w: r.widM, K, movedM: x - x0 - r.lenM / 2 };
  });
}
''' + lattice + r'''function buildGrating(S, H, mats, h) {
  const wood = mats.woodDark, pale = mats.woodPale || mats.woodDark, K = h.K, { x, l, w } = h, gg = new THREE.Group();
  const hatchVoid = new THREE.MeshStandardMaterial({ color: 0x0b0906, roughness: 1.0 });
  const hx = l / 2, hz = w / 2, line = hatchLine(S, H, x, hx + K.headT);
  const ramp = p => [p[0], p[1] + line.y0 + line.m * (p[0] - x), p[2]];
  const quadInto = (acc, ...q) => {
    const [p1, p2, p3, p4] = q.map(ramp), b = acc.pos.length / 3;
    acc.pos.push(...p1, ...p2, ...p3, ...p4);
    const ux = p2[0] - p1[0], uy = p2[1] - p1[1], uz = p2[2] - p1[2];
    const vx = p4[0] - p1[0], vy = p4[1] - p1[1], vz = p4[2] - p1[2];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const m = Math.hypot(n[0], n[1], n[2]) || 1;
    for (let k = 0; k < 4; k++) acc.nrm.push(n[0] / m, n[1] / m, n[2] / m);
    acc.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  const accMesh = (acc, mat, name) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(acc.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(acc.nrm, 3));
    g.setIndex(acc.idx);
    const o = new THREE.Mesh(g, mat); o.name = name; gg.add(o);
  };
  const none = () => ({ pos: [], nrm: [], idx: [] });
  /* the board lies in a rabbet in the coaming's upper edge, its top 1 cm under that edge */
  const BAR = K.bar, PITCH = K.bar + K.open, yT = K.coamH - 0.01, yB = yT - Math.min(0.076, K.coamH * 0.8);
  const nx = Math.max(2, Math.round((l - BAR) / PITCH)), nz = Math.max(2, Math.round((w - BAR) / PITCH));
  const px = (l - BAR) / nx, pz = (w - BAR) / nz;     // true pitch, so the frame closes
  const X0 = x - hx, Z0 = -hz, A = none();
  const topQ = (x0, x1, z0, z1) => quadInto(A, [x0, yT, z0], [x0, yT, z1], [x1, yT, z1], [x1, yT, z0]);
  /* the top: full-length batten strips, and between them the ledges' tops between holes */
  for (let j = 0; j <= nz; j++) topQ(X0, X0 + l, Z0 + j * pz, Z0 + j * pz + BAR);
  for (let j = 0; j < nz; j++) {
    const za = Z0 + j * pz + BAR, zb = Z0 + (j + 1) * pz;
    for (let k = 0; k <= nx; k++) topQ(X0 + k * px, X0 + k * px + BAR, za, zb);
    /* the holes: four walls each, from the top down through the board, facing inward */
    for (let k = 0; k < nx; k++) {
      const xa = X0 + k * px + BAR, xb = X0 + (k + 1) * px;
      quadInto(A, [xa, yB, za], [xa, yT, za], [xa, yT, zb], [xa, yB, zb]);
      quadInto(A, [xb, yB, zb], [xb, yT, zb], [xb, yT, za], [xb, yB, za]);
      quadInto(A, [xb, yB, za], [xb, yT, za], [xa, yT, za], [xa, yB, za]);
      quadInto(A, [xa, yB, zb], [xa, yT, zb], [xb, yT, zb], [xb, yB, zb]);
    }
  }
  accMesh(A, wood, 'hatch-board');
  /* the coaming, a mitred ring: the coamings proper fore and aft, coamT thick, and the head-ledges athwart, headT thick.
     Its heel is under the planks at its own outer edge, where the camber has carried the deck down; its upper outer
     edge is eased; its inner face runs down past the board's edge, which is the rabbet. */
  const C = none(), foot = line.drop(hz + K.coamT) - 0.06, e = Math.min(0.02, K.coamT * 0.25);
  const sect = [[1, foot], [1, K.coamH - e], [1 - e / K.coamT, K.coamH], [0, K.coamH], [0, yB - 0.01]];
  for (let i = 0; i < sect.length - 1; i++) for (const sg of [1, -1]) {
    const [[d1, h1], [d2, h2]] = [sect[i], sect[i + 1]], a = d => hx + d * K.headT, c = d => hz + d * K.coamT;
    { const A1 = [x + sg * a(d1), h1, -c(d1)], B1 = [x + sg * a(d1), h1, c(d1)], A2 = [x + sg * a(d2), h2, -c(d2)], B2 = [x + sg * a(d2), h2, c(d2)];
      if (sg > 0) quadInto(C, B1, A1, A2, B2); else quadInto(C, A1, B1, B2, A2); }
    { const A1 = [x - a(d1), h1, sg * c(d1)], B1 = [x + a(d1), h1, sg * c(d1)], A2 = [x - a(d2), h2, sg * c(d2)], B2 = [x + a(d2), h2, sg * c(d2)];
      if (sg > 0) quadInto(C, A1, B1, B2, A2); else quadInto(C, B1, A1, A2, B2); }
  }
  accMesh(C, pale, 'hatch-coaming');
  /* the hatchway under the board: dark, because it opens on the unlit space below */
  const V = none();
  quadInto(V, [X0, yB + 0.004, Z0], [X0, yB + 0.004, Z0 + w], [X0 + l, yB + 0.004, Z0 + w], [X0 + l, yB + 0.004, Z0]);
  accMesh(V, hatchVoid, 'hatch-void');
  gg.userData.hatch = { name: h.name, x: +x.toFixed(4), l, w, coamH: K.coamH, coamT: K.coamT, headT: K.headT, from: h.from };
  return tag(gg, 'grating', h.name, h.what);
}
/* the deck along the middle line under a hatch, as one straight line: y0 at its middle, m its rise aft, and bad, the
   farthest the deck stands from that line. drop(z) is how far the camber has fallen at half-breadth z. */
function hatchLine(S, H, x, r) {
  const L = S.lwl, uD = X => { let a = 0, b = 1; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if ((m - 0.5) * L + H.rake(m) < X) a = m; else b = m; } return (a + b) / 2; };
  const crown = X => { const u = uD(X); return H.deck(u) + deckCamberAt(S, H, u, 0); };
  const ya = crown(x - r), yb = crown(x + r), m = (yb - ya) / (2 * r), y0 = (ya + yb) / 2;
  let bad = 0; for (let k = -3; k <= 3; k++) bad = Math.max(bad, Math.abs(crown(x + r * k / 4) - y0 - m * r * k / 4));
  const half = Math.min(...[-r, 0, r].map(d => Math.abs(deckEdge(S, H, uD(x + d))[2])));
  const u = uD(x), drop = z => Math.min(...[-r, 0, r].map(d => { const q = uD(x + d); return deckCamberAt(S, H, q, z) - deckCamberAt(S, H, q, 0); })) - bad;
  return { y0, m, bad, half, u, drop };
}
/* nothing is tested that lies under the deck, or that moves: ropes, sails and the spars they hang from */
const HATCH_SKIP = new Set(['capstan', 'deck', 'planking', 'frames', 'keel', 'waterway', 'wale', 'rail', 'grating', 'sail', 'yard', 'boom', 'gaff', 'sprit', 'crossbeam', 'oar']);
function seatHatches(S, group, mats) {
  const H = hullSurface(S), L = S.lwl, Z = hatchClass(S), R = S.hatchways || {}, P = new THREE.Vector3(), M = new THREE.Matrix4();
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert(), cut = [];
  const tris = [];
  for (const o of capObstacles([group], inv, pt => !HATCH_SKIP.has(pt.key) && !CAP_CLEAR_ROPE.test(pt.key))) {
    if (o.zA > 3.5) continue;
    const I = o.I, n = I ? I.count : o.n, v = [0, 1, 2].map(() => new THREE.Vector3());
    for (let i = 0; i < n; i += 3) {
      for (let j = 0; j < 3; j++) v[j].fromArray(o.W, 3 * (I ? I.getX(i + j) : i + j));
      if (Math.min(...v.map(q => Math.abs(q.z))) > 3.5 && v[0].z * v[1].z > 0 && v[0].z * v[2].z > 0) continue;
      tris.push({ t: new THREE.Triangle(v[0].clone(), v[1].clone(), v[2].clone()), key: o.key, x0: Math.min(...v.map(q => q.x)), x1: Math.max(...v.map(q => q.x)) });
    }
  }
  const caps = capstanStations(S).filter(c => !c.classStation).map(c => ({ x: (c.u - 0.5) * L, r: c.D / 2 + 0.3 }));
  const bx = new THREE.Box3();
  const why = h => {
    const rx = h.l / 2 + h.K.headT, rz = h.w / 2 + h.K.coamT, ln = hatchLine(S, H, h.x, rx);
    if (ln.bad > 0.03) return 'a step in the deck';
    if (rz > ln.half * 0.8) return 'the ship\'s side';
    for (const c of caps) if (Math.abs(h.x - c.x) < rx + c.r) return 'capstan/the capstan';
    for (const q of cut) if (Math.abs(h.x - q.x) < rx + q.l / 2 + q.K.headT + 0.4) return 'grating/the next hatch';
    const c = h.K.k * 0.15, tilt = Math.abs(ln.m) * rx;
    bx.min.set(h.x - rx - c, ln.y0 + ln.drop(rz) - tilt + 0.05, -rz - c); bx.max.set(h.x + rx + c, ln.y0 + tilt + h.K.coamH + 0.5, rz + c);
    for (const q of tris) if (q.x1 > bx.min.x && q.x0 < bx.max.x && bx.intersectsTriangle(q.t)) return q.key;
    return null;
  };
  const size = (h) => ` It is ${h.l.toFixed(1)} m fore and aft and ${h.w.toFixed(1)} m across.`;
  const add = (h, from, txt) => { h.from = from; h.what = PARTS.grating.what + size(h) + txt; cut.push(h); group.add(buildGrating(S, H, mats, h)); };
  if (R.list) { for (const h of hatchRows(S, H)) add(h, 'record', R.card || ''); return; }
  const lost = [], mx = (S.masts || []).map(m => (m.at - 0.5) * L + H.rake(m.at)).sort((a, b) => a - b);
  /* a count from the record is one hatch to each space between two masts, from the middle of the space outward */
  const want = R.count ? mx.slice(0, -1).map((a, i) => ({ name: 'Cargo hatch ' + (i + 1), x: (a + mx[i + 1]) / 2, lo: a, hi: mx[i + 1], s: Z.main }))
    : [['Fore hatch', 0.30, Z.fore], ['Main hatch', 0.50, Z.main], ['After hatch', 0.70, Z.after]].map(([name, u, s]) => ({ name, x: (u - 0.5) * L, lo: -0.36 * L, hi: 0.38 * L, s }));
  for (const q of want) {
    let first = null, hit = null;
    for (let k = 0; k <= 120 && !hit; k++) for (const sg of k ? [1, -1] : [1]) {
      const h = { name: q.name, x: q.x + sg * k * 0.2, l: q.s[0], w: q.s[1], K: Z.K };
      if (h.x < q.lo || h.x > q.hi || k * 0.2 > 0.2 * L) continue;
      const y = why(h); if (!k) first = y;
      if (!y) { hit = h; break; }
    }
    if (hit) add(hit, 'class', R.card || (S.year > 1850 ? ' Its size is a class figure and no plate of it has been read.'
      : ' The size is what Steel\'s table of 1805 gives a ship of her breadth' + (S.year > 1700 ? '.' : ', carried to a ship of another time or place: no source on disk gives hers.') + ' No plate has been read for where it stood.'));
    else lost.push({ name: q.name, u: +(0.5 + q.x / L).toFixed(3), blockedBy: first });
  }
  if (lost.length) group.userData.hatchUnseated = lost;
}

function seatClassCapstans(S, group, mats) {''')
s("  if (FINE && S.capstan && S.capstan.form !== 'spill') seatClassCapstans(S, group, mats);",
"""  /* and so do the hatches, before it: they stand on every timber hull with a laid deck (round 384) */
  if (FINE && !(S.build === 'iron' || S.build === 'steel') && deckCovering(S).mode === 1) seatHatches(S, group, mats);
  if (FINE && S.capstan && S.capstan.form !== 'spill') seatClassCapstans(S, group, mats);""")
s("  const capstanUnseated = group.userData.capstanUnseated;   // r346, set by seatClassCapstans\n","  const capstanUnseated = group.userData.capstanUnseated;   // r346, set by seatClassCapstans\n  const hatchUnseated = group.userData.hatchUnseated;       // r384, set by seatHatches\n")
s("furled: FURLED, capstanUnseated, coverLitN,","furled: FURLED, capstanUnseated, hatchUnseated, coverLitN,")
s("/* ── THE HATCHWAYS (round 384)", r"""/* ── THE BOAT STANDS ON TWO SKIDS (r383), AND THE SKIDS SPAN A HATCH (round 384). A merchant ship's long boat stood over
   her main hatch. A skid that crosses a hatch is a beam over its coaming with a chock under each end, on the deck outboard
   of the coaming; every other skid goes down to the deck. The boat is seated when it is built and again when the hatches
   are cut. */
function seatBoat(S, H, group, mats, hatches) {
  const bm = group.children.find(o => o.userData.boatSeat); if (!bm) return;
  for (const o of group.children.filter(o => o.userData.boatSkid || o.userData.skidChock)) group.remove(o);
  const wood = mats.woodDark, B = S.beam, { skids, boomed, keelLow, xB, bl, uDeck } = bm.userData.boatSeat, sw = B * 0.030 * (boomed ? 1.4 : 1);
  const tops = [], Q = skids.map(q0 => ({ ...q0 }));
  if (!boomed) for (const h of hatches) {
    const rx = h.l / 2 + h.K.headT, ln = hatchLine(S, H, h.x, rx);
    if (Math.abs(h.x - xB) > rx + bl / 2) continue;
    tops.push(ln.y0 + Math.abs(ln.m) * rx + h.K.coamH);
    for (const q of Q) if (Math.abs(q.x - h.x) < rx + sw / 2 + 0.03) {
      q.over = ln.y0 + ln.m * (q.x - h.x) + Math.abs(ln.m) * sw / 2 + h.K.coamH + 0.02;
      q.half = Math.max(q.half, h.w / 2 + h.K.coamT + 0.25);
      const uq = uDeck(q.x); q.foot = H.deck(uq) + deckCamberAt(S, H, uq, q.half);
    }
  }
  const skidTop = Math.max(...Q.map(q => q.over ? q.over + 0.14 : q.crown + (boomed ? Math.max(0.22, B * 0.018) : 0.18)), ...tops.map(y => y + 0.05));
  bm.position.y = skidTop + keelLow; bm.userData.skidBoat.overHatch = tops.length > 0;
  for (const q of Q) {        // each skid from its own foot, or from over the coaming, up to the keel
    const y0 = q.over || q.foot;
    const box = (h, yc, w, z, f) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(sw, h, w), wood); m.position.set(q.x, yc, z); m.userData[f] = true;
      group.add(boomed ? tag(m, 'boat', 'Skid beam', 'A beam laid across the waist from one rail to the other. The ship\'s boat rides on two of them, over the deck where the jeer capstan is worked.')
                       : tag(m, 'boat', 'Boat skids'));
    };
    box(skidTop - y0, (skidTop + y0) / 2, 2 * q.half, 0, 'boatSkid');
    if (q.over) for (const e of [-1, 1]) box(y0 + 0.04 - q.foot, (y0 + 0.04 + q.foot) / 2, 0.18, e * (q.half - 0.09), 'skidChock');
  }
}

/* ── THE HATCHWAYS (round 384)""")
s("    if (o.zA > 3.5) continue;\n", r"    const boat = /^boat\/(Ship's boat|Boat skids|Skid beam)/.test(o.key);"+"\n")
s("tris.push({ t: new","tris.push({ boat, t: new")
s("for (const q of tris) if (q.x1","/* the boat stands over the main hatch, or over a cargo hatch, and over no other */\n    for (const q of tris) if (!(q.boat && /^(Main|Cargo)/.test(h.name)) && q.x1")
s("    if (ln.bad > 0.03) return 'a step in the deck';","    if (ln.bad > 0.03 || Math.abs(ln.m) > 0.12) return 'step/a step in the deck';")
s(r"return 'the ship\'s side';",r"return 'side/the ship\'s side';")
s("  if (R.list) { for (const h of hatchRows(S, H)) add(h, 'record', R.card || ''); return; }","  if (R.list) { for (const h of hatchRows(S, H)) add(h, 'record', R.card || ''); seatBoat(S, H, group, mats, cut); return; }")
s("  if (lost.length) group.userData.hatchUnseated = lost;","  seatBoat(S, H, group, mats, cut);\n  if (lost.length) group.userData.hatchUnseated = lost;")
s("""  const caps = capstanStations(S).filter(c => !c.classStation).map(c => ({ x: (c.u - 0.5) * L, r: c.D / 2 + 0.3 }));
""","""  /* the capstans as drawn: a class hatch moves clear of them */
  const caps = group.children.filter(o => o.userData.capstanStation && (R.capstanFirst || !o.userData.capstanStation.classStation)).map(o => ({ x: o.position.x, r: o.userData.capstanStation.drumDiaM / 2 + 0.3 }));
""")
a=t.index("  /* and so do the hatches, before it: they stand"); b=t.index("\n\n",a)
t=t[:a]+"""  /* and the hatches, on every timber hull with a laid deck (round 384): before the capstan, which moves clear of them, unless
     the record says the capstan takes the deck first (hatchways.capstanFirst) and the hatches move clear of it. */
  const hatched = FINE && !(S.build === 'iron' || S.build === 'steel') && deckCovering(S).mode === 1, capFirst = !!(S.hatchways && S.hatchways.capstanFirst);
  if (hatched && !capFirst) seatHatches(S, group, mats);
  if (FINE && S.capstan && S.capstan.form !== 'spill') seatClassCapstans(S, group, mats);
  if (hatched && capFirst) seatHatches(S, group, mats);"""+t[b:]
s("  const why = h => {","  const why = (h, under) => {")
s("if (!(q.boat && /^(Main|Cargo)/.test(h.name))","if (!(q.boat && (under || /^(Main|Cargo)/.test(h.name)))")
s("/* the boat stands over the main hatch, or over a cargo hatch, and over no other */","/* the boat stands over the main hatch or a cargo hatch, and over another only where no other place is clear */")
s("for (let k = 0; k <= 120 && !hit; k++) for (const sg","for (const under of [false, true]) for (let k = 0; k <= 120 && !hit; k++) for (const sg")
s("const y = why(h); if (!k) first = y;","const y = why(h, under); if (!k && !under) first = y;")
s("    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, zA = 1e9;\n","    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, zA = 1e9, zP = 0;\n")
s("      zA = Math.min(zA, Math.abs(P.z));\n","      zA = Math.min(zA, Math.abs(P.z)); zP |= P.z < 0 ? 1 : 2;\n")
s("    out.push({ key: pt.key + '/' + pt.name,","    if (zP === 3) zA = 0;   /* r384: a wall across the middle line has no vertex near it: Wyoming's after house was never tested */\n    out.push({ key: pt.key + '/' + pt.name,")
open(R+'web/js/hull.js','w').write(t)
