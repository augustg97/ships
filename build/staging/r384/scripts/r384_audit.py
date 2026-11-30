R='/Users/augustgweon/Ships/'
t=open(R+'build/staging/r384/audit.head.js').read()
def s(a,b,n=1):
    global t
    assert t.count(a)==n,(t.count(a),a[:90]); t=t.replace(a,b)
s("        else if (!undecked && timber && !steelDeck && !part[k])\n","        /* r384: a hull whose hatches were all unseated says what stood in each one's way; A-HATCH holds that to account */\n        else if (!undecked && timber && !steelDeck && !part[k] && !((g.userData.hatchUnseated || []).length >= 3))\n")
s("if (p && /^(Boat skids|Skid beam)$/.test(p.name)) skids.push(o); });","if (p && /^(Boat skids|Skid beam)$/.test(p.name)) (o.userData.skidChock ? chocks : skids).push(o); });")
s("decks = [], skids = []; let boat = null;","decks = [], skids = [], chocks = []; let boat = null;")
s("        for (const s of skids) { const q = new THREE.Box3().setFromObject(s).applyMatrix4(inv), y = ray((q.min.x + q.max.x) / 2, q.max.z - 0.01);\n",
"""        /* r384: a skid that spans a hatch stands on a chock at each end; the chock's foot is the skid's, and it reaches the beam */
        const boxOf = m => new THREE.Box3().setFromObject(m).applyMatrix4(inv);
        for (const c of chocks) { const q = boxOf(c), up = skids.map(boxOf).some(k => Math.abs((k.min.x + k.max.x - q.min.x - q.max.x) / 2) < 0.05 && k.min.y < q.max.y && k.max.y > q.max.y && Math.abs(q.min.z) < k.max.z + 0.01);
          const y = ray((q.min.x + q.max.x) / 2, q.max.z > 0 ? q.max.z - 0.01 : q.min.z + 0.01);
          if (!up) say(v.id, 'a skid chock under no skid', `top at y ${q.max.y.toFixed(3)}`);
          if (y === null || Math.abs(y - q.min.y) > 0.03) say(v.id, 'a boat\\'s skid off the deck', `a chock's foot at y ${q.min.y.toFixed(3)}, the deck at ${y === null ? 'no deck' : y.toFixed(3)}`); }
        for (const s of skids) { const q = boxOf(s), y = ray((q.min.x + q.max.x) / 2, q.max.z - 0.01);
""")
s("          if (!boat.userData.skidBoat.overWaist && (y ===","          const onChocks = chocks.map(boxOf).filter(c => Math.abs((c.min.x + c.max.x - q.min.x - q.max.x) / 2) < 0.05).length === 2;\n          if (!boat.userData.skidBoat.overWaist && !onChocks && (y ===")
s("    /* ── A-STERN-ON-FACE (round 355)","""    /* ── A-HATCH (round 384): A HATCH IS CUT WHERE NOTHING STANDS, AT A SIZE SOMEONE RECORDED, AND ITS COAMING LIES ON THE DECK.
       The three gratings stood at u 0.30, 0.50 and 0.70 of every timber hull, 0.055 of her length by 0.425 of her breadth, one
       level board each. Masts, boats, skids, benches and a funnel stood in them, and on a deck that sheers one end floated. TEST
       from the BUILT scene in hull space: (a) no triangle of a solid part crosses the box over the hatch, from 0.05 m over the
       deck to 0.4 m over the coaming, 0.1 m clear each way (scaled with the hull under 6.25 m beam); a boat or its skids may
       be over the coaming and not in it; (b) the coaming's outer foot is under the deck mesh by ray all round, and its head
       stands over the deck by the recorded height at the middle line; (c) the clear opening is Steel's, from this rule's own
       copy of his Folio XXI, for a recorded ship and for a class ship of before 1850; (d) a recorded hatch is at its recorded
       distance from the mast, or moved by a capstan whose clearance takes the recorded station; (e) as many as the record
       counts, else three, less those the builder names in hatchUnseated, and each of those has something standing at its
       class station; (f) no two overlap. */
    if (!(H.build === 'iron' || H.build === 'steel') && SHIPS_HULL.hullSurface && (part.grating || (g.userData.hatchUnseated || []).length)) {
      g.updateMatrixWorld(true);
      const ft = (f, i) => (f + i / 12) * 0.3048, inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), M = new THREE.Matrix4(), HSh = SHIPS_HULL.hullSurface(H);
      const hs = [], decks = [], solid = [];
      const SK = new Set(['capstan', 'deck', 'planking', 'frames', 'keel', 'waterway', 'wale', 'rail', 'grating', 'sail', 'yard', 'boom', 'gaff', 'sprit', 'crossbeam', 'oar']);
      const RP = /stay|shroud|sheet|brace|halyard|lift|tack|bowline|clew|bunt|fall|rope|coil|ratline|lanyard|jeer|tye|rigging|line|vang|pendant|tackle|guy/i;
      const pOf = o => { for (let q = o; q; q = q.parent) if (q.userData && q.userData.part) return q.userData.part; return null; };
      g.traverse(o => { const p = o.userData && o.userData.part;
        if (p && p.key === 'grating' && !o.isMesh) hs.push(o);
        if (!o.isMesh) return; const q = pOf(o); if (!q) return; if (q.key === 'deck') decks.push(o);
        if (!SK.has(q.key) && !RP.test(q.key)) solid.push([o, q]); });
      const kb = Math.min(1, H.beam / ft(20, 6)), tri = new THREE.Triangle(), v3 = [0, 1, 2].map(() => new THREE.Vector3());
      const boxHit = (b, skipBoat) => { for (const [o, q] of solid) { if (skipBoat && q.key === 'boat') continue;
        const A = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : A.count; M.multiplyMatrices(inv, o.matrixWorld);
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); if (!o.geometry.boundingBox.clone().applyMatrix4(M).intersectsBox(b)) continue;
        for (let i = 0; i < n; i += 3) { for (let j = 0; j < 3; j++) v3[j].fromBufferAttribute(A, I ? I.getX(i + j) : i + j).applyMatrix4(M);
          tri.set(v3[0], v3[1], v3[2]); if (b.intersectsTriangle(tri)) return `${q.key}/${q.name}`; } } return null; };
      const down = new THREE.Vector3(0, -1, 0).transformDirection(g.matrixWorld);
      const ray = (x, z, yTop) => { const h = new THREE.Raycaster(new THREE.Vector3(x, yTop, z).applyMatrix4(g.matrixWorld), down).intersectObjects(decks, false); return h.length ? h[0].point.clone().applyMatrix4(inv).y : null; };
      const bf = H.beam / 0.3048, COL = [[20.5, 5 + 6 / 12, 4 + 8 / 12, 4 + 2 / 12, 4, 2 + 10 / 12, 4], [25, 5.5, 4 + 8 / 12, 4 + 2 / 12, 4, 2 + 10 / 12, 4], [27.5, 7 + 4 / 12, 5 + 4 / 12, 4.5, 4 + 4 / 12, 4.5, 4 + 4 / 12],
        [32, 7 + 4 / 12, 5 + 4 / 12, 4.5, 4 + 4 / 12, 4.5, 4 + 4 / 12], [36, 7, 5.5, 4.5, 4 + 4 / 12, 4.5, 4 + 4 / 12], [42, 7, 5.5, 4.5, 4 + 4 / 12, 4.5, 4 + 4 / 12]];
      const col = j => { if (bf <= COL[0][0]) return COL[0][j] * kb * 0.3048; for (let i = 0; i + 1 < COL.length; i++) if (bf <= COL[i + 1][0])
        return (COL[i][j] + (COL[i + 1][j] - COL[i][j]) * (bf - COL[i][0]) / (COL[i + 1][0] - COL[i][0])) * 0.3048; return COL[5][j] * 0.3048; };
      const REC = { 'ship-of-the-line': { 'Main hatch': [ft(8, 6), ft(6, 4), 1, 'aft', -ft(6, 0)], 'Fore hatch': [ft(4, 9), ft(4, 9), 0, 'fore', ft(32, 3)], 'After hatch': [ft(4, 8), ft(4, 8), 1, 'fore', ft(6, 6)], above: ft(0, 3.5) },
        'east-indiaman': { 'Main hatch': [ft(7, 0), ft(5, 6), 1, 'aft', -ft(4, 4)], 'Fore hatch': [ft(4, 6), ft(4, 4), 0, 'fore', ft(20, 6)], 'After hatch': [ft(4, 6), ft(4, 4), 1, 'fore', ft(14, 4)], above: ft(0, 3) } }[v.id];
      if (!!REC !== !!(H.hatchways && H.hatchways.list)) say(v.id, 'a hatch record this rule has no copy of', '');
      const got = [], caps = []; g.traverse(o => { if (o.userData.capstanStation) caps.push([o.position.x, o.userData.capstanStation.drumDiaM]); });
      for (const o of hs) {
        const q = o.userData.part, mB = o.children.find(c => c.name === 'hatch-board'), mC = o.children.find(c => c.name === 'hatch-coaming');
        if (!mB || !mC) { say(v.id, 'a hatch without a coaming or a grating', q.name); continue; }
        const b = new THREE.Box3().setFromObject(mB).applyMatrix4(inv), c = new THREE.Box3().setFromObject(mC).applyMatrix4(inv);
        const l = b.max.x - b.min.x, w = b.max.z - b.min.z, x = (b.min.x + b.max.x) / 2, up = c.max.y + 1.2;
        got.push([c.min.x, c.max.x, q.name]);
        const A = mC.geometry.attributes.position, pts = []; for (let i = 0; i < A.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(A, i));
        /* (b) the foot, all round: along each outer bottom edge the lowest coaming vertices' line against the deck by ray */
        const end = sg => pts.filter(p => Math.abs(p.x - (sg < 0 ? c.min.x : c.max.x)) < 0.02), low = sg => Math.min(...end(sg).map(p => p.y)), top = sg => Math.max(...pts.filter(p => sg * (p.x - x) > 0).map(p => p.y));
        let float = 0, n = 0; const fy = X => low(-1) + (low(1) - low(-1)) * (X - c.min.x) / (c.max.x - c.min.x);
        for (let k = 0; k <= 8; k++) for (const [X, Z] of [[c.min.x + (c.max.x - c.min.x) * k / 8, c.max.z], [c.min.x + (c.max.x - c.min.x) * k / 8, c.min.z], [c.min.x, c.min.z + (c.max.z - c.min.z) * k / 8], [c.max.x, c.min.z + (c.max.z - c.min.z) * k / 8]]) {
          const y = ray(X, Z, up); n++; if (y === null || fy(X) > y - 0.005) float++; }
        if (float) say(v.id, 'a hatch off the deck', `${q.name}: ${float} of ${n} points of its coaming's foot are not under the planks`);
        const want = REC ? REC.above : 0.33 * kb, head = (top(-1) + top(1)) / 2, dk = [-1, 0, 1].map(k => ray(x + k * l * 0.5, 0.001, up)), d0 = dk.includes(null) ? null : (dk[0] + dk[2]) / 2;
        if (d0 === null || Math.abs(head - d0 - want) > 0.05) say(v.id, 'a hatch\\'s coaming off its height', `${q.name}: ${d0 === null ? 'no deck' : (head - d0).toFixed(3)} m over the deck, the record's ${want.toFixed(3)}`);
        /* (a) */
        const cl = 0.1 * kb, lo = Math.min(...dk.map(y => y === null ? 1e9 : y));
        const B1 = new THREE.Box3(new THREE.Vector3(c.min.x - cl, lo + 0.05, c.min.z - cl), new THREE.Vector3(c.max.x + cl, c.max.y + 0.4, c.max.z + cl)), h1 = boxHit(B1, true);
        if (h1) say(v.id, 'a part standing in a hatch', `${q.name} at x ${x.toFixed(2)}: ${h1}`);
        const B2 = new THREE.Box3(new THREE.Vector3(c.min.x + 0.01, lo + 0.02, c.min.z + 0.01), new THREE.Vector3(c.max.x - 0.01, c.min.y, c.max.z - 0.01)); B2.max.y = Math.min(top(-1), top(1));
        const solid0 = solid.splice(0); solid.push(...solid0.filter(([, p]) => p.key === 'boat')); const h2 = boxHit(B2, false); solid.splice(0); solid.push(...solid0);
        if (h2) say(v.id, 'a boat in a hatch', `${q.name}: ${h2}`);
        for (const [cx, D] of caps) if (cx > c.min.x - D / 2 - 0.28 && cx < c.max.x + D / 2 + 0.28) say(v.id, 'a capstan on a hatch', q.name);
        /* (c) (d) */
        const j = /^Main/.test(q.name) ? 1 : /^Fore/.test(q.name) ? 3 : 5, late = H.year > 1850 || (H.hatchways && H.hatchways.count);
        const W = REC ? REC[q.name] : late ? [H.lwl * 0.055, H.lwl * 0.055 * 64 / 88] : [col(j), col(j + 1)];
        if (!W || Math.abs(l - W[0]) > 0.02 || Math.abs(w - W[1]) > 0.02) say(v.id, 'a hatch off its size', `${q.name}: ${l.toFixed(3)} by ${w.toFixed(3)} m, ${W ? W[0].toFixed(3) + ' by ' + W[1].toFixed(3) : 'no row'}`);
        if (REC && W) { const ms = H.masts.map(m => (m.at - 0.5) * H.lwl + HSh.rake(m.at)).sort((a, e) => a - e), x0 = ms[W[2]] + W[4] + (W[3] === 'aft' ? -W[0] : 0), off = b.min.x - x0;
          const blocked = caps.some(([cx, D]) => cx > x0 - 0.2 - D / 2 - 0.3 && cx < x0 + W[0] + 0.2 + D / 2 + 0.3);
          if (Math.abs(off) > 0.03 && !(blocked && Math.abs(off) < 2.2)) say(v.id, 'a hatch off its recorded station', `${q.name}: ${off.toFixed(2)} m`); }
      }
      const lost = g.userData.hatchUnseated || [], due = REC ? 3 : (H.hatchways && H.hatchways.count) || 3;
      if (hs.length + lost.length !== due) say(v.id, 'hatches miscounted', `${hs.length} drawn and ${lost.length} unseated, ${due} due`);
      if (H.hatchways && H.hatchways.count && hs.length !== due) say(v.id, 'a recorded hatch not cut', `${hs.length} of ${due}`);
      for (const q of lost) { const x = (q.u - 0.5) * H.lwl, y = HSh.deck(q.u); if (!boxHit(new THREE.Box3(new THREE.Vector3(x - 0.7, y + 0.05, -0.7), new THREE.Vector3(x + 0.7, y + 1.2, 0.7)), true)) say(v.id, 'a hatch left out where nothing stands', `${q.name} at u ${q.u}`); }
      got.sort((a, e) => a[0] - e[0]); for (let i = 0; i + 1 < got.length; i++) if (got[i][1] > got[i + 1][0] - 0.1) say(v.id, 'two hatches in one place', `${got[i][2]} and ${got[i + 1][2]}`);
    }
    /* ── A-STERN-ON-FACE (round 355)""")
open(R+'Research/audit-hulls.js','w').write(t)
