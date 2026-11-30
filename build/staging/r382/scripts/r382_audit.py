R='/Users/augustgweon/Ships/'; t=open(R+'build/staging/r382/audit.before.js').read()
def s(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a); t=t.replace(a,b)
s("        const cb = mine[0][1], deck = isl ? HSg.islandDeck(gi.u) : HSg.deck(gi.u);\n        if (Math.abs(cb.min.y - deck) > 0.02) note('a carriage off its deck', `${tag}: trucks at ${cb.min.y.toFixed(3)}, the deck at ${deck.toFixed(3)}`);\n",
"""        /* ── A-TRUCKS-ON-DECK (round 382): EVERY TRUCK STANDS ON THE DECK UNDER IT. Until r382 (b) tested the carriage's
           lowest vertex against H.deck at the gun's station, the height of the deck's EDGE. The deck is cambered, so the
           74's hind trucks stood 0.10 m in her planks, and the test passed because the fore truck's foot was nearest the
           edge. TEST, from the BUILT scene: the lowest vertex of the fore trucks (between the trunnions and the face) and
           of the hind trucks (within 0.3 m of the breech) each stand within 0.02 m of the deck MESH found by a ray
           straight down through them. */
        const cb = mine[0][1], cmT = mine[0][0], taT = cmT.geometry.attributes.position, McT = new THREE.Matrix4().multiplyMatrices(invG, cmT.matrixWorld), pT = new THREE.Vector3();
        let deck = isl ? HSg.islandDeck(gi.u) : HSg.deck(gi.u);
        { const lows = [null, null];
          for (let j = 0; j < taT.count; j++) { pT.fromBufferAttribute(taT, j).applyMatrix4(McT); const tt = Math.abs(pT.z) - breech;
            const w = tt > len * 3 / 7 - 0.35 ? 0 : Math.abs(tt) < 0.3 ? 1 : -1; if (w < 0) continue;
            if (!lows[w] || pT.y < lows[w].y) lows[w] = pT.clone(); }
          lows.forEach((p, w) => { if (!p) return note('a carriage without its trucks', tag);
            const yD = deckUnder(p, isl); if (yD === null) return note('a truck with no deck under it', tag);
            if (w === 0 && !isl) deck = yD;
            if (Math.abs(p.y - yD) > 0.02) note('a truck off its deck', `${tag}, ${w ? 'hind' : 'fore'}: foot at ${p.y.toFixed(3)}, the deck under it ${yD.toFixed(3)}`); }); }
""")
s("      let nCarried = 0;\n      for (const [o, isl] of guns) {","""      const deckMs = []; g.traverse(o => { if (!o.isMesh) return; let p = null; for (let q = o; q && !p; q = q.parent) p = q.userData && q.userData.part;
        if (o.userData.islandDeck) deckMs.push([o, true]); else if (p && p.key === 'deck' && !/Waterplane|Gunwale|log/i.test(p.name || '')) deckMs.push([o, false]); });
      const deckUnder = (p, isl) => { const o = p.clone().setY(p.y + 0.6).applyMatrix4(g.matrixWorld), d = new THREE.Vector3(0, -1, 0).transformDirection(g.matrixWorld);
        const L0 = deckMs.filter(q => q[1] === isl).map(q => q[0]), keep = L0.map(q => q.material);
        L0.forEach(q => { q.material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); });
        const h = new THREE.Raycaster(o, d).intersectObjects(L0, false); L0.forEach((q, i) => { q.material = keep[i]; });
        return h.length ? h[0].point.clone().applyMatrix4(invG).y : null; };
      let nCarried = 0;
      for (const [o, isl] of guns) {
        /* ── A-GUN-SIZE (round 382): A GUN IS THE SIZE OF ITS RECORD. hull.guns gives a deck's piece by its shot and length.
           Until r382 one size served all three of the 74's decks. READ from the barrel's own lathe: the length from the
           base ring to the mouth within 5 mm, the bore within 1 mm of 21/20 of the shot, the shot by Muller's 4 in for
           9 lb. An unrecorded tier is not tested. */
        const gRec = H.guns && (isl ? H.guns.islands : (H.guns.tiers || [])[(o.userData.tierGun || {}).deck]);
        if (gRec && o.geometry.type === 'LatheGeometry') { const Q = o.geometry.parameters.points, rm = Math.max(...Q.map(q => q.x)), y0 = Math.min(...Q.filter(q => q.x >= 0.98 * rm).map(q => q.y));
          const ln = Math.max(...Q.map(q => q.y)) - y0, bore = 2 * Q[Q.length - 2].x, want = 0.1016 * Math.cbrt(gRec.lb / 9) * 1.05;
          if (Math.abs(ln - gRec.lenM) > 0.005 || Math.abs(bore - want) > 0.001) note('a gun off its record', `${isl ? 'island' : 'tier'}: ${ln.toFixed(3)} m, bore ${bore.toFixed(4)}; a ${gRec.lb}-pounder is ${gRec.lenM} m, bore ${want.toFixed(4)}`); }""")
s("      if (cars.length !== nCarried) note(","""      /* ── A-GUN-GEAR (round 382): A GUN OVER ITS DECK HAS ITS BREECHING AND TACKLES. Until r382 the 74's 42 carriages stood
         on the open deck with nothing to hold them. TEST on a hull with recorded ports, from the BUILT scene: for each
         carriage, on each side of the gun, (a) the breeching ('gun-breechings') reaches within 0.12 m of the button's neck and within 0.10 m of
         the ship's side (the skin, or the barricade's face) beyond the port's edge; (b) a tackle ('gun-tackles') stands beside the carriage;
         (c) no vertex of either lies more than 2 cm in the deck under it; (d) the breeching's own length from the side's
         ring to the carriage's is the length it has with the gun run in a third of its length, within 2% (Falconer). */
      if (cars.length && Array.isArray(H.tierPorts)) {
        const ropes = {}; g.traverse(o => { if (o.isMesh && (o.name === 'gun-breechings' || o.name === 'gun-tackles')) { const a = o.geometry.attributes.position, Mx = new THREE.Matrix4().multiplyMatrices(invG, o.matrixWorld);
          for (let j = 0; j < a.count; j++) (ropes[o.name] = ropes[o.name] || []).push(new THREE.Vector3().fromBufferAttribute(a, j).applyMatrix4(Mx)); } });
        for (const [m, cb] of cars) { const K = m.userData.carriage || {}, onIsl = K.yDeck > HSg.deck(uOfX(K.x)) + 0.5;
          for (const e of [-1, 1]) { const near = n => (ropes[n] || []).filter(p => Math.sign(p.z) === K.sgn && (p.x - K.x) * e > 0 && Math.abs(p.x - K.x) < 1.66 && Math.abs(p.y - K.yAxis) < 1.2 && Math.abs(p.z) < K.zFace + 0.2);
            const b = near('gun-breechings'), t = near('gun-tackles'), tg = `carriage at x ${K.x.toFixed(2)} side ${K.sgn}, ${e > 0 ? 'aft' : 'fore'}`;
            if (!b.length || !t.length) { note('a gun without its breeching or tackle', `${tg}: ${b.length} and ${t.length} vertices`); continue; }
            const neck = new THREE.Vector3(K.x, K.yAxis, K.sgn * (K.zFace - K.len * 2 / 3 - 1.02 * K.c)), dn = Math.min(...b.map(p => p.distanceTo(neck)));
            if (dn > 0.12) note('a breeching off its gun\\'s button', `${tg}: ${dn.toFixed(3)} m`);
            const out = b.reduce((q, p) => Math.abs(p.z) > Math.abs(q.z) ? p : q, b[0]);
            const skin = onIsl ? Math.abs(SHIPS_HULL.surfacePoint(H, HSg, uOfX(out.x), 1)[2]) : faceAt(uOfXY(out.x, out.y), out.y);
            if (skin - Math.abs(out.z) > 0.10 || skin - Math.abs(out.z) < -0.01) note('a breeching off the ship\\'s side', `${tg}: ${(skin - Math.abs(out.z)).toFixed(3)} m inside the skin`);
            let worst = null; for (const p of [...b.filter((_, i) => i % 5 === 0), ...t.filter((_, i) => i % 5 === 0)]) { if (p.y - K.yDeck > 0.2) continue; const yD = deckUnder(p, onIsl); if (yD !== null && yD - p.y > 0.02 && (!worst || yD - p.y > worst)) worst = yD - p.y; }
            if (worst) note('gun gear in the deck', `${tg}: ${worst.toFixed(3)} m`);
            const R = K && m.userData.gear && m.userData.gear[e > 0 ? 'breechP' : 'breechN'];
            if (!R || Math.abs(R.drawn - R.taut) > 0.02 * R.taut) note('a breeching not long enough to load the gun', `${tg}: ${R ? R.drawn + ' m drawn, ' + R.taut + ' m run in' : 'no read'}`); } }
      }
      if (cars.length !== nCarried) note(""")
s("    /* ── A-STERN-ON-FACE (round 355)","""    /* ── A-BOAT-INSIDE (round 382): AN OPEN BOAT HAS AN INSIDE. The skid boat was a shell drawn on its outer face only, so
       from above it was one curved plank and the deck showed through it. TEST on every skid boat (userData.skidBoat), from
       the BUILT scene, with the materials' own sides: rays straight down at seven stations and three breadths inside the
       gunwale meet some part of the boat before they pass its keel; the boat has at least three thwarts, each within
       5 cm of the shell's side (a square-ended plank against a flared one), and none outside it. */
    g.traverse(bm => { if (!bm.userData || !bm.userData.skidBoat) return;
      g.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), bb = new THREE.Box3().setFromObject(bm).applyMatrix4(inv);
      const down = new THREE.Vector3(0, -1, 0).transformDirection(g.matrixWorld), Lb = bb.max.x - bb.min.x, Bb = bb.max.z - bb.min.z, zc = (bb.max.z + bb.min.z) / 2;
      let miss = 0, n = 0;
      for (let i = 0; i < 7; i++) for (const w of [-0.5, 0, 0.5]) { const o = new THREE.Vector3(bb.min.x + Lb * (0.2 + 0.1 * i), bb.max.y + 0.5, zc + w * 0.55 * Bb).applyMatrix4(g.matrixWorld); n++;
        if (!new THREE.Raycaster(o, down).intersectObject(bm, true).length) miss++; }
      if (miss) say(v.id, 'a boat you can see through', `${miss} of ${n} rays from above pass through the skid boat`);
      const th = bm.children.filter(c => c.name === 'boat-thwart');
      if (th.length < 3) say(v.id, 'a boat with no thwarts', `${th.length}`);
      for (const t of th) { const tb = new THREE.Box3().setFromObject(t).applyMatrix4(inv), yM = (tb.max.y + tb.min.y) / 2, xM = (tb.max.x + tb.min.x) / 2;
        const keep = bm.material; bm.material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
        const h = new THREE.Raycaster(new THREE.Vector3(xM, yM, zc).applyMatrix4(g.matrixWorld), new THREE.Vector3(0, 0, 1).transformDirection(g.matrixWorld)).intersectObject(bm, false); bm.material = keep;
        if (!h.length) { say(v.id, 'a thwart outside its boat', `x ${xM.toFixed(2)}`); continue; }
        const gap = h[0].point.clone().applyMatrix4(inv).z - tb.max.z;
        if (gap > 0.05 || gap < -0.03) say(v.id, 'a thwart that does not meet the shell', `x ${xM.toFixed(2)}: ${gap.toFixed(3)} m short`); } });
    /* ── A-STERN-ON-FACE (round 355)""")
open(R+'Research/audit-hulls.js','w').write(t); open(R+'web/audit-hulls.js','w').write(t)
