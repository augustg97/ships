import json
R='/Users/augustgweon/Ships/'
p=R+'web/js/hull.js'; t=open(p).read()
def s(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:80]); t=t.replace(a,b)
s("    buildGuns(S, group, mats.iron || mats.woodDark);\n","    buildGuns(S, group, mats.iron || mats.woodDark);\n    buildPortLids(S, group, mats);\n")
s("  islandGun: { stage: 3, name: 'Quarterdeck guns',","""  portLid: { stage: 3, name: 'Port lids',
    what: 'A shutter over each gun-deck port, hinged at the top and hauled up level when the port is open. Steel (1805) gives every gun-deck port of a 74 a lid of English oak on two iron hinges 4 in broad, with a lining 1 1/8 in thick that fits into the opening. Two port ropes run from rings on the lid up through lead pipes in the side, one over each hinge, to tackles on the gun deck. Steel gives no lid to the upper-deck ports, whose sills stand twice as high over the water. Eckersberg painted the lids of the Russian 74 Asow (1828) raised over her lower ports, in the ochre of the band around them.' },
  islandGun: { stage: 3, name: 'Quarterdeck guns',""")
s("""/* ── THE GREAT GUN'S BARREL (round 361)""","""/* ── THE GUN-DECK PORT LIDS (round 381) ─────────────────────────────────────────────────
 * hull.tierPorts[d].lid. Steel's Folio XXV (Port Lids): "Every gun-deck port to be fitted with a substantial lid
 * made of English oak", the stops of the ports not less than 3 1/2 in; Folio XXVI: the linings fitted into the
 * stops 1 1/8 in thick, two iron hinges 4 in broad and 1 1/8 in thick at the shoulder, shackle rings 3 in in the
 * clear, a lead pipe 1 3/8 in through the side over each hinge for the port rope. "The hooks to be driven high
 * enough up above the stop of the port, that the underside of the lid may be clear of the underside of the upper
 * sills, when the lids are opened level. The foremost and after lids to be hung with the sheer of the ship when
 * opened." So each lid is drawn open and level, its underside clear of the port's head, the foremost and the
 * after one sloped along the deck's own line. The lid is the opening plus the stop at its two sides and its foot
 * (the hinge is at the head); the lining is the opening, 1 cm clear all round. The plank's thickness and the
 * pipe's height are CLASS figures (lid.contested). The paint is the band's (lid.paint, Asow). */
function buildPortLids(S, group, mats) {
  const rec = Array.isArray(S.tierPorts) ? S.tierPorts : [];
  if (!rec.some(t => t && t.lid)) return;
  const H = hullSurface(S), ST = tierPortStations(S), g = new THREE.Group(), UP = new THREE.Vector3(0, 1, 0);
  const wood = { pos: [], idx: [] }, iron = { pos: [], idx: [] }, rings = [], ropes = [], pipes = [];
  /* a box on a frame: o the corner's origin, spans a0..a1 along A, b0..b1 along B, c0..c1 along C; wound outward */
  const box = (G, o, A, B, C, a0, a1, b0, b1, c0, c1) => {
    const P = (a, b, c) => [o.x + A.x * a + B.x * b + C.x * c, o.y + A.y * a + B.y * b + C.y * c, o.z + A.z * a + B.z * b + C.z * c];
    const flip = new THREE.Vector3().crossVectors(A, B).dot(C) < 0;
    for (const q of [[P(a0, b0, c0), P(a0, b1, c0), P(a1, b1, c0), P(a1, b0, c0)], [P(a0, b0, c1), P(a1, b0, c1), P(a1, b1, c1), P(a0, b1, c1)],
                     [P(a0, b0, c0), P(a1, b0, c0), P(a1, b0, c1), P(a0, b0, c1)], [P(a0, b1, c0), P(a0, b1, c1), P(a1, b1, c1), P(a1, b1, c0)],
                     [P(a0, b0, c0), P(a0, b0, c1), P(a0, b1, c1), P(a0, b1, c0)], [P(a1, b0, c0), P(a1, b1, c0), P(a1, b1, c1), P(a1, b0, c1)]]) {
      const k = G.pos.length / 3; q.forEach(v => G.pos.push(...v));
      if (flip) G.idx.push(k, k + 2, k + 1, k, k + 3, k + 2); else G.idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
  };
  const lids = [];
  rec.forEach((R, d) => {
    if (!R || !R.lid || !ST[d]) return;
    const D = R.lid, ports = ST[d].ports;
    ports.forEach((p, k) => {
      const at = (u, y) => { const q = surfacePoint(S, H, u, vAtY(S, H, u, y)); return new THREE.Vector3(q[0], y, Math.abs(q[2])); };
      const endPort = k === 0 || k === ports.length - 1;
      const slope = endPort ? (H.deck(p.uHi) - H.deck(p.uLo)) / (p.x1 - p.x0) : 0;
      const a = at(p.uLo, p.head), b = at(p.uHi, p.head);
      for (const sgn of [-1, 1]) {
        const M = v => new THREE.Vector3(v.x, v.y, sgn * v.z), pa = M(a), pb = M(b);
        const T = new THREE.Vector3(pb.x - pa.x, 0, pb.z - pa.z).normalize();
        const N = new THREE.Vector3(-T.z, 0, T.x); if (N.z * sgn < 0) N.negate();
        T.y = slope; T.normalize();
        const V = new THREE.Vector3().crossVectors(T, N); if (V.y < 0) V.negate();
        const tl = D.liningM, tp = D.plankM, stop = D.stopM, w = R.wM, gap = 0.01;
        const o = M(a).add(M(b)).multiplyScalar(0.5); o.y = p.head + Math.abs(slope) * (w / 2 + stop) + gap;
        /* the hinge edge stands clear of the side over the whole lid's end, which flares or tumbles home */
        let off = 0;
        for (const u of [p.uLo - stop / S.lwl, p.u, p.uHi + stop / S.lwl]) for (const dy of [0, tl + tp + D.hingeThickM])
          off = Math.max(off, M(at(u, o.y + dy)).sub(o).dot(N));
        const n0 = off + gap;
        box(wood, o, T, N, V, -(w / 2 - 0.01), w / 2 - 0.01, n0 + 0.02, n0 + R.hM - 0.01, 0, tl);
        box(wood, o, T, N, V, -(w / 2 + stop), w / 2 + stop, n0, n0 + R.hM + stop, tl, tl + tp);
        const lid = { deck: d, k, sgn, x: p.x, under: +o.y.toFixed(4), head: +p.head.toFixed(4), n0: +n0.toFixed(4), out: +(R.hM + stop).toFixed(4) };
        for (const side of [-1, 1]) {
          const c = side * w * 0.30, hb = D.hingeBroadM / 2;
          box(iron, o, T, N, V, c - hb, c + hb, n0 - gap, n0 + (R.hM + stop) * 0.82, tl + tp, tl + tp + D.hingeThickM);
          /* the shackle's ring, standing on the lid near its outer edge, and the port rope to the pipe over the hinge */
          const rg = o.clone().addScaledVector(T, c).addScaledVector(N, n0 + (R.hM + stop) * 0.90).addScaledVector(V, tl + tp + D.ringClearM / 2);
          const rr = D.ringClearM / 2 + 0.0127, Pr = [];
          for (let i = 0; i <= 8; i++) Pr.push(rg.clone().addScaledVector(T, rr * Math.cos(i * Math.PI / 4)).addScaledVector(V, rr * Math.sin(i * Math.PI / 4)));
          for (let i = 0; i < 8; i++) rings.push([Pr[i], Pr[i + 1]]);
          const uq = p.u + (p.uHi - p.uLo) * (c / w), hole = M(at(uq, o.y + tl + tp + D.pipeUpM));
          pipes.push([hole.clone().addScaledVector(N, -0.03), hole.clone().addScaledVector(N, 0.025)]);
          ropes.push([rg.clone().addScaledVector(V, rr), hole.clone().addScaledVector(N, 0.02)]);
          if (side > 0) lid.hole = hole.toArray().map(v => +v.toFixed(4));
        }
        lids.push(lid);
      }
    });
  });
  const ochre = new THREE.MeshStandardMaterial({ roughness: 0.82 }); ochre.color.setRGB(0.700, 0.525, 0.355);
  const geo = G => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(G.pos, 3)); q.setIndex(G.idx); q.computeVertexNormals(); return q; };
  const ironMat = mats.iron || mats.woodDark, w = new THREE.Mesh(geo(wood), ochre), ir = new THREE.Mesh(geo(iron), ironMat);
  w.userData.solid = true; ir.userData.solid = true; w.name = 'port-lids'; w.userData.portLids = lids;
  g.add(w); g.add(ir);
  const add = (segs, r, m, name) => { const q = ropeMesh(segs, r, m); if (q) { q.name = name; g.add(q); } };
  add(rings, 0.0127, ironMat, 'port-lid-rings'); add(pipes, 0.026, ironMat, 'port-lid-pipes');
  add(ropes, 0.0127, mats.ropeSolid || mats.spar, 'port-ropes');
  group.add(tag(g, 'portLid'));
}

/* ── THE GREAT GUN'S BARREL (round 361)""")
open(p,'w').write(t)
p=R+'web/data/vessels.json'; v=open(p).read()
lid={"liningM":0.0286,"stopM":0.0889,"plankM":0.0762,"hingeBroadM":0.1016,"hingeThickM":0.0286,"ringClearM":0.0762,"pipeUpM":0.46,"paint":"band",
 "provenance":"RECORDED, r381: Steel (1822), Folio XXV (leaf 535, build/staging/r381/dl/leaf535.jpg), Port Lids, the 74's column: every gun-deck port has a lid of English oak; stops of the ports not less than 3.5 in. Folio XXVI (leaf 537): linings fitted into the stops 1 1/8 in thick; two iron hinges 4 in broad and 1 1/8 in thick at the shoulder; shackle bolts 1 in, their rings 3 in in the clear; a lead pipe 1 3/8 in through the side over each hinge. The lids open level with the underside clear of the upper sill; the foremost and the after one are hung with the sheer. PLATE READ: Eckersberg's Asow (1828; build/staging/r312/plates/asow.jpg, about 30 px/m) shows a lid raised level over each lower port, its outer face in the ochre of the band.",
 "contested":"The plank of the lid (3 in) and the height of the pipe over the lid (0.46 m) are CLASS figures: Steel puts the holes 'as high up as possible, on the inside'. The lid is drawn as the opening plus a stop's breadth at its sides and foot, a reading of 'stops not less than 3.5 in'. Asow's lids are at the plate's limit: their outer faces are ochre, and the inner faces and the ironwork cannot be read. The inner face is drawn in the same ochre. The scuttles of 9 in by 6 in, which Steel gives only to ports hung with horseshoe hinges, are not drawn. Upper-deck ports: Asow shows half-ports there; none is drawn."}
a='"aftOpen": true,\n'; assert v.count(a)==1
v=v.replace(a,a+'            "lid": '+json.dumps(lid,ensure_ascii=False)+',\n')
v2=v.replace(" THE LIDS. Steel gives the gun-deck ports lids; none is drawn.",""); assert v2!=v
json.loads(v2); open(p,'w').write(v2)
