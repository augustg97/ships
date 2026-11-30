R='/Users/augustgweon/Ships/'; B=R+'build/staging/r385/'
t=open(B+'audit.head.js').read()
mk="    /* ── A-STERN-ON-FACE (round 355):"
assert t.count(mk)==1
rule=r"""    /* ── A-DECK-WORKS (round 385): THE RAISED DECKS' FURNITURE IS STEEL'S, STANDS ON ITS DECK, AND NOTHING STANDS IN IT.
       The 74's quarterdeck and forecastle were bare plank, and each ended at the waist in a solid wall 1.0 m high. TEST from
       the BUILT scene in hull space, against this rule's own copy of Steel's 74-gun column: (a) every work is built; (b) its
       heights over the deck under it, by ray onto the island's deck mesh, and its clear sizes; (c) no triangle of another solid
       part, or of another work, crosses it (a rail's end lets into the bulwark's stanchion); (d) no island wall stands over
       the deck's edge where the rail is; (e) a timber hull with islands that says nothing (no deckWorks) is convicted. */
    if (!(H.build === 'iron' || H.build === 'steel') && H.islands && SHIPS_HULL.hullSurface && part.forecast) {
      if (!H.deckWorks) say(v.id, 'raised decks with no furniture recorded', 'hull.islands and no hull.deckWorks');
      else {
        g.updateMatrixWorld(true);
        const ft = (f, i) => (f + i / 12) * 0.3048, inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), M = new THREE.Matrix4(), V = new THREE.Vector3(), HSd = SHIPS_HULL.hullSurface(H);
        const RPd = /stay|shroud|sheet|brace$|braces|halyard|lift|tack|bowline|clew|bunt|fall|rope|coil|ratline|lanyard|jeer|tye|rigging|line|vang|pendant|tackle|guy/i, KEY = /^(breastwork|belfry|deckWay|deckGrating|braceBitts|galleyFunnel)$/;
        const pOf = o => { for (let q = o; q; q = q.parent) if (q.userData && q.userData.part) return q.userData.part; return null; };
        const works = [], solid = [], decks = [], walls = [];
        g.traverse(o => { if (!o.isMesh) return; const p = pOf(o); if (!p) return; if (KEY.test(p.key)) { works.push([o, p]); return; }
          if (p.key === 'forecast') { (o.userData.islandDeck ? decks : walls).push(o); return; }
          if (!/^(deck|frames|bulwarkStanchion|planking|sail|yard|boom|gaff|waterway)$/.test(p.key) && !RPd.test(p.key)) solid.push([o, p]); });
        const hb = o => { M.multiplyMatrices(inv, o.matrixWorld); return new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(M); };
        const get = (name, mesh) => works.filter(([o, p]) => p.name === name && o.name === mesh).map(([o]) => o);
        const down = new THREE.Vector3(0, -1, 0).transformDirection(g.matrixWorld);
        const dY = (x, z) => { const h = new THREE.Raycaster(new THREE.Vector3(x, 30, z).applyMatrix4(g.matrixWorld), down).intersectObjects(decks, false); return h.length ? h[0].point.clone().applyMatrix4(inv).y : null; };
        const near = (what, got, want, tol) => { if (got === null || !(Math.abs(got - want) <= tol)) say(v.id, 'a deck work off its recorded size', `${what}: ${got === null ? 'not read' : got.toFixed(3)} m, Steel's ${want.toFixed(3)}`); };
        const one = (name, mesh, f, n) => { const m = get(name, mesh); if (m.length < (n || 1)) { say(v.id, 'a recorded deck work not built', `${name}/${mesh}: ${m.length}`); return; } m.forEach(o => f(hb(o), o)); };
        const P = ft(0, 3);
        for (const [n, sg, rtop, sided] of [['Quarterdeck', 1, ft(3, 6) - P, ft(1, 3)], ['Forecastle', -1, ft(1, 10) - P, ft(1, 2)]]) {
          one(n + ' breast rail', 'breast-rail', (b, o) => { const y = dY((b.min.x + b.max.x) / 2, 0); near(n + ' breast rail over the deck', y === null ? null : b.max.y - y, rtop, 0.02);
            if (y !== null && b.min.y > y + 0.01) say(v.id, 'a deck work off its deck', n + ' breast rail');
            const e = HSd.islandOf ? H.islands.list.find(i => i.name === n).u[sg > 0 ? 0 : 1] : null, hw = Math.abs(SHIPS_HULL.surfacePoint(H, HSd, e, 1)[2]);
            if (b.max.z < hw - 0.35 || b.max.z > hw || b.min.z > -hw + 0.35) say(v.id, 'a breast rail that does not cross its deck', `${n}: z ${b.min.z.toFixed(2)}..${b.max.z.toFixed(2)}, the side at ${hw.toFixed(2)}`);
            let over = 0; for (const w of walls) { M.multiplyMatrices(inv, w.matrixWorld); const A = w.geometry.attributes.position, I = w.geometry.index; for (let i = 0; i < I.count; i += 3) { const q = [0, 1, 2].map(j => new THREE.Vector3().fromBufferAttribute(A, I.getX(i + j)).applyMatrix4(M));
              if (q.some(p => p.z > 1) && q.some(p => p.z < -1) && q.every(p => Math.abs(p.x - b.min.x) < 1.5) && Math.max(...q.map(p => p.y)) > y + 0.05) over++; } }
            if (over) say(v.id, 'a wall where the breast rail stands', `${n}: ${over} triangles over the deck's edge`); });
          one(n + ' breast rail', 'breast-beam', b => { near(n + ' breast beam sided', b.max.x - b.min.x - 0.02, sided, 0.03); const y = dY((b.min.x + b.max.x) / 2, 0); near(n + ' breast beam under the deck', y === null ? null : y - b.min.y, ft(1, 4), 0.02); });
        }
        one('Belfry', 'belfry-frame', b => { const y = dY((b.min.x + b.max.x) / 2, 0); near('the belfry over the deck', y === null ? null : b.max.y - y, ft(2, 10) - P + ft(0, 6), 0.02); near('the belfry across', b.max.z - b.min.z - 0.12, ft(3, 1), 0.02); });
        one('Belfry', 'bell', b => { const y = dY((b.min.x + b.max.x) / 2, 0); if (y === null || b.min.y < y + 0.15 || b.max.y > y + ft(2, 7)) say(v.id, 'a bell out of its frame', ''); });
        const size = (n, l, w, c) => one(n, 'hatch-void', b => { if (l) near(n + ' fore and aft', b.max.x - b.min.x, l, 0.02); near(n + ' across', b.max.z - b.min.z, w, 0.02); }) || one(n, 'hatch-coaming', b => {
          const x = (b.min.x + b.max.x) / 2, y = [b.min.x, b.max.x].map(X => dY(X, 0)); near(n + ' coaming over the deck', y.includes(null) ? null : b.max.y - Math.max(...y), c, 0.035);
          for (const X of [b.min.x + 0.01, b.max.x - 0.01]) for (const z of [b.min.z, 0, b.max.z]) { const q = dY(X, z); if (q === null || b.min.y > q) say(v.id, 'a deck work off its deck', n + ' coaming at x ' + X.toFixed(2)); } });
        size('Quarterdeck ladderway', ft(3, 0), ft(5, 2), ft(0, 4)); size('Forecastle ladderway', ft(2, 0), ft(5, 7), ft(0, 3)); size('Steam gratings', ft(50, 0) / 12 - ft(0, 9.5), ft(5, 7), ft(0, 3)); size('Quarterdeck gratings', ft(90, 0) / 25 - ft(0, 10), ft(5, 0), ft(0, 4));
        one('Quarterdeck ladderway', 'way-rail', b => { const y = dY((b.min.x + b.max.x) / 2, 0); near('the ladderway newels over the deck', y === null ? null : b.max.y - y, ft(3, 6), 0.04); });
        one('Galley funnel', 'funnel-coaming', b => { const x = (b.min.x + b.max.x) / 2; near("the funnel coaming's top over the upper deck", b.max.y - HSd.deck(x / H.lwl + 0.5), ft(7, 9), 0.06); near('the funnel coaming across', b.max.z - b.min.z, ft(3, 3), 0.02); });
        one('Brace bitts', 'brace-bitts', (b, o) => { const y = dY((b.min.x + b.max.x) / 2, 0); near('the brace bitts over the deck', y === null ? null : b.max.y - y, ft(3, 9), 0.02);
          const ms = H.masts.map(m => (m.at - 0.5) * H.lwl + HSd.rake(m.at)).sort((a, c) => a - c); if (!(b.min.x > ms[1] + 0.3 && b.max.x < ms[1] + 3)) say(v.id, 'brace bitts not abaft the main mast', ''); });
        /* (c) each mesh cut into the boxes it was built of; a hatch's or a bell's own box */
        const pieces = []; for (const [o, p] of works) { M.multiplyMatrices(inv, o.matrixWorld); if (!/^(breast|belfry-frame|belfry-iron|way-rail|funnel|brace)/.test(o.name)) { pieces.push([hb(o), p, o]); continue; }
          const A = o.geometry.attributes.position, I = o.geometry.index; for (let i = 0; i < I.count; i += 36) { const b = new THREE.Box3(); for (let k = i; k < i + 36; k++) b.expandByPoint(V.fromBufferAttribute(A, I.getX(k)).applyMatrix4(M)); pieces.push([b, p, o]); } }
        const bad = {}, T = new THREE.Triangle(), q3 = [0, 1, 2].map(() => new THREE.Vector3());
        for (const [o, p] of solid) { const bb = hb(o), A = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : A.count;
          for (const [b0, pw] of pieces) { const b = b0.clone().expandByScalar(-0.004); if (!bb.intersectsBox(b)) continue; M.multiplyMatrices(inv, o.matrixWorld);
            for (let i = 0; i < n; i += 3) { for (let j = 0; j < 3; j++) q3[j].fromBufferAttribute(A, I ? I.getX(i + j) : i + j).applyMatrix4(M); T.set(q3[0], q3[1], q3[2]); if (b.intersectsTriangle(T)) { bad[`${pw.name} and ${p.key}/${p.name}`] = 1; break; } } } }
        for (let i = 0; i < pieces.length; i++) for (let j = 0; j < i; j++) if ((pieces[i][1].name !== pieces[j][1].name || (/^hatch-coaming/.test(pieces[i][2].name) && pieces[i][2].name === pieces[j][2].name)) && pieces[i][0].clone().expandByScalar(-0.012).intersectsBox(pieces[j][0])) bad[`${pieces[i][1].name} and ${pieces[j][1].name}`] = 1;
        for (const k of Object.keys(bad)) say(v.id, 'a part standing in a deck work', k);
      }
    }
"""
# one() returns undefined, so size()'s || runs both
t=t.replace(mk,rule+mk)
open(R+'Research/audit-hulls.js','w').write(t)
