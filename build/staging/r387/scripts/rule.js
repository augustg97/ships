    /* ── A-STAY-ON-MAST (round 387): A STAYSAIL'S STAY ENDS ON ITS MASTS. Each end of the built rope (the middle of its
       four corners) lies within the pole of the mast it is made fast to, at that end's own height, read from the mast's
       segments (userData.seg). The 74's stood over the masts' feet, up to 2.2 m from the raked poles. */
    {
      g.updateMatrixWorld(true);
      const invS = new THREE.Matrix4().copy(g.matrixWorld).invert(), segsOf = {};
      g.traverse(o => { if (o.isMesh && o.userData.seg && o.userData.seg.mi !== undefined) (segsOf[o.userData.seg.mi] = segsOf[o.userData.seg.mi] || []).push(o.userData.seg); });
      /* the axis of mast i at height y, and whether a piece stands there */
      const axisAt = (i, y) => { const L = (segsOf[i] || []).filter(s => y >= s.footY - 0.05 && y <= s.headY + 0.05); const s = L[L.length - 1]; return s ? { x: s.footX + (s.headX - s.footX) * (y - s.footY) / (s.headY - s.footY), w: (segsOf[i].indexOf(s)) } : null; };
      const rMax = H.beam * 0.030;
      g.traverse(o => { const F = o.isMesh && o.userData.staysail; if (!F) return;
        const A = o.geometry.attributes.position, M = new THREE.Matrix4().multiplyMatrices(invS, o.matrixWorld), V = new THREE.Vector3(), P = [0, 4].map(k => { const c = new THREE.Vector3(); for (let j = k; j < k + 4; j++) c.add(V.fromBufferAttribute(A, j).applyMatrix4(M)); return c.multiplyScalar(0.25); });
        P.sort((a, b) => a.x - b.x);
        [[P[0], F.mi - 1], [P[1], F.mi]].forEach(([p, i]) => { const a = axisAt(i, p.y); if (!a) { if (segsOf[i]) say(v.id, "a staysail's stay off its mast", `mast ${F.mi}, stay ${F.k}: no piece of mast ${i} stands at ${p.y.toFixed(2)}`); return; }
          if (Math.abs(p.x - a.x) > rMax) say(v.id, "a staysail's stay off its mast", `mast ${F.mi}, stay ${F.k}: its end on mast ${i} is ${Math.abs(p.x - a.x).toFixed(2)} m from the mast's axis at ${p.y.toFixed(2)}`); }); });

      /* ── A-STANDING (round 387): A FULL-RIGGED SHIP'S STAYS AND BACKSTAYS, PIECE BY PIECE. The rule keeps its own copy of Steel's
         110-to-74-gun column (Art of Rigging, 1806): the rope's round, inches. From the BUILT ropes: each is there; its own
         thickness is c / 2 pi; it leaves its own mast inside the pole and on the piece it holds; it ends where Steel ends it (a
         ring round the bowsprit or the mast, the bees, an eye-bolt on the deck MESH by ray, the mast ahead); a lead's block is
         close abaft the mast ahead; it crosses nothing solid. A backstay's lower deadeye stands on a channel of its own mast,
         abaft the mast, and the number of them is the table's. Sails, other ropes, and the side, rail and masthead blocks by
         a backstay are not tested. And a timber ship with recorded channels and raised decks and no `standing` is convicted. */
      if (!(H.build === 'iron' || H.build === 'steel') && H.islands && H.channels && !H.standing) say(v.id, 'a full-rigged ship with no stays recorded', 'hull.islands, hull.channels and no hull.standing');
      if (H.standing) {
        const ST = { 'Fore stay': [0, 18, 'bowsprit'], 'Fore preventer stay': [0, 11.5, 'bowsprit'], 'Fore topmast stay': [0, 8.5, 'bees'], 'Fore topmast preventer stay': [0, 6.5, 'bees'], 'Fore topgallant stay': [0, 4.5, 'bees'],
          'Main stay': [1, 19, 'stem'], 'Main preventer stay': [1, 13, 'mast'], 'Main topmast stay': [1, 8.5, 'deck'], 'Main topmast preventer stay': [1, 6.5, 'deck'], 'Main topgallant stay': [1, 4.5, 'lead'],
          'Mizen stay': [2, 8.5, 'deck'], 'Mizen topmast stay': [2, 5, 'lead'], 'Mizen topgallant stay': [2, null, 'lead'] };
        const BS = { '0topmast': [3, 7], '0topgallant': [2, 4], '1topmast': [3, 7], '1topgallant': [2, 4], '2topmast': [2, null], '2topgallant': [1, null] };
        const pOf = o => { for (let q = o; q; q = q.parent) if (q.userData && q.userData.part) return q.userData.part; return null; };
        const stays = {}, backs = {}, solid = [], decks = [], chans = [], rings = [], fitD = []; let sprit = null;
        g.traverse(o => { if (!o.isMesh) return; const p = pOf(o); if (!p) return;
          if (o.userData.standingStay) { stays[p.name] = o; return; }
          if (o.userData.standingBackstays) { backs[o.userData.standingBackstays.mi + o.userData.standingBackstays.from] = o; return; }
          if (p.key === 'stayFit') { if (o.geometry.type === 'TorusGeometry') rings.push(o.position.clone()); else if (o.userData.stayFit && o.userData.stayFit.kind === 'deadeye') fitD.push(o.position.clone()); return; }
          if (p.key === 'bowsprit') sprit = o;
          if (p.key === 'channel' && o.userData.channel) chans.push(o);
          if (p.key === 'deck' && !/Waterplane|Gunwale|log/i.test(p.name || '') || (p.key === 'forecast' && o.userData.islandDeck)) decks.push(o);
          if (!/stay|shroud|sheet|brace$|braces|halyard|lift|tack|bowline|clew|bunt|fall|rope|coil|ratline|lanyard|jeer|tye|rigging|line|vang|pendant|tackle|guy|sail|parrel|reef|footrope|bowse/i.test(p.key)) solid.push([o, p]); });
        const cast = (a, b, list) => { const A = a.clone().applyMatrix4(g.matrixWorld), B = b.clone().applyMatrix4(g.matrixWorld), d = B.clone().sub(A), L = d.length(); const rc = new THREE.Raycaster(A, d.normalize(), 0, L), out = [];
          for (const [o, p] of list) { const s = o.material.side; o.material.side = THREE.DoubleSide; for (const h of rc.intersectObject(o, false)) out.push([p, o, h.point.clone().applyMatrix4(invS), h.distance * a.distanceTo(b) / L]); o.material.side = s; } return out; };
        /* the rope's own vertices: the middle and half-width of each end of each of its legs */
        const legs = o => { const A = o.geometry.attributes.position, M = new THREE.Matrix4().multiplyMatrices(invS, o.matrixWorld), out = []; for (let k = 0; k < A.count; k += 8) { const c = [k, k + 4].map(q => { const m = new THREE.Vector3(), W = []; for (let j = q; j < q + 4; j++) { const w = new THREE.Vector3().fromBufferAttribute(A, j).applyMatrix4(M); W.push(w); m.add(w); } m.multiplyScalar(0.25); return { m, hw: W[0].distanceTo(W[1]) / 2 }; }); out.push(c); } return out; };
        const pieceOf = (i, y) => { const L = (segsOf[i] || []).slice().sort((a, b) => a.si - b.si); return L; };
        const headOn = (what, i, from, m) => { const L = pieceOf(i, m.y), a = axisAt(i, m.y), want = { lower: 0, topmast: 1, topgallant: 2 }[from];
          if (!a || Math.hypot(m.x - a.x, m.z) > rMax) { say(v.id, 'a stay off its masthead', `${what}: ${a ? Math.hypot(m.x - a.x, m.z).toFixed(2) + ' m from the axis' : 'no mast'} at ${m.y.toFixed(2)}`); return; }
          const s = L[want]; if (!s || m.y < s.headY - 0.40 * (s.headY - s.footY) || m.y > s.headY + 0.01) say(v.id, 'a stay on the wrong piece of its mast', `${what}: leaves at ${m.y.toFixed(2)}, the ${from} mast's head is ${s ? s.headY.toFixed(2) : 'not built'}`); };
        for (const [n, [i, inch, where]] of Object.entries(ST)) {
          const o = stays[n]; if (!o) { say(v.id, 'a recorded stay not built', n); continue; }
          const U = o.userData.standingStay, L = legs(o), E = L[L.length - 1][1].m, at = n;
          const hw = L[0][0].hw; if (inch && Math.abs(hw * 2 * Math.PI / 0.0254 - inch) > 0.05) say(v.id, 'a stay off its recorded size', `${n}: ${(hw * 2 * Math.PI / 0.0254).toFixed(2)} in round, Steel's ${inch}`);
          headOn(n, i, U.from, L[0][0].m);
          if (where === 'bowsprit' || where === 'mast') { const R = rings.map(r => r.distanceTo(E)).sort((a, b) => a - b)[0]; if (!(R < 2.6)) say(v.id, 'a stay made fast to nothing', `${n}: the nearest collar is ${R === undefined ? 'none' : R.toFixed(2) + ' m off'}`);
            const end = L[0][0].m.clone().sub(E).normalize(), far = E.clone().addScaledVector(end, -2.6), hit = cast(E, far, solid).filter(h => h[0].key === where || (where === 'mast' && h[0].key === 'mast'))[0]; if (!hit) say(v.id, 'a stay that misses what it is made fast to', `${n}: the line of the stay does not meet the ${where}`); }
          if (where === 'bees' && sprit) { const b = new THREE.Box3().setFromBufferAttribute(sprit.geometry.attributes.position).applyMatrix4(new THREE.Matrix4().multiplyMatrices(invS, sprit.matrixWorld)); const t = (E.x - b.max.x) / (b.min.x - b.max.x), y = b.min.y + (b.max.y - b.min.y) * t; if (t < 0.9 || t > 1.01 || Math.abs(E.y - y) > 0.45 || Math.abs(E.z) > 0.35) say(v.id, 'a stay made fast to nothing', `${n}: ends at ${t.toFixed(2)} of the bowsprit, ${(E.y - y).toFixed(2)} m over its line`); }
          if (where === 'deck') { const h = cast(E.clone().add(new THREE.Vector3(0, 1.5, 0)), E.clone().add(new THREE.Vector3(0, -1.5, 0)), decks.map(d => [d, { key: 'deck' }])).sort((a, b) => b[2].y - a[2].y)[0]; if (!h || Math.abs(h[2].y - E.y) > 0.04) say(v.id, 'a stay that does not end on the deck', `${n}: ${h ? (E.y - h[2].y).toFixed(3) + ' m over the deck' : 'no deck'}`); }
          if (where === 'deck' || where === 'lead') { const B = L[0][1].m, a = axisAt(i - 1, B.y); if (!a || B.x - a.x < 0.05 || B.x - a.x > 1.0 || Math.abs(B.z) > 0.3) say(v.id, "a stay's lead off the mast ahead", `${n}: ${a ? (B.x - a.x).toFixed(2) + ' m abaft the axis' : 'no mast'} at ${B.y.toFixed(2)}`);
            if (n === 'Mizen stay') { const h = cast(B, B.clone().add(new THREE.Vector3(0, -8, 0)), decks.map(d => [d, { key: 'deck' }])).sort((p, q) => q[2].y - p[2].y)[0]; if (!h || Math.abs(B.y - h[2].y - 12 * 0.3048) > 0.12) say(v.id, "a stay's lead off the mast ahead", `the mizen stay's collar stands ${h ? (B.y - h[2].y).toFixed(2) : '?'} m over the deck, Steel's twelve feet`); } }
          if (where === 'lead') { const a = axisAt(i - 1, E.y); if (!a || E.x - a.x > 1.0) say(v.id, 'a stay made fast to nothing', `${n}: its lower end at x ${E.x.toFixed(2)}`); }
          if (n === 'Main preventer stay') { const M0 = legs(stays['Main stay'] || o), x = E.x + 1, yOf = LL => { const a = LL[0][0].m, b = LL[0][1].m; return a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x); }; if (yOf(L) < yOf(M0) - 0.02 && stays['Main stay']) say(v.id, 'a preventer stay under its stay', `${n}: ${yOf(L).toFixed(2)} against ${yOf(M0).toFixed(2)} at x ${x.toFixed(1)}`); }
          L.forEach(([a, b], k) => { for (const [p, m, pt, d] of cast(a.m, b.m, solid)) { if (p.key === 'mast' && k === 0 && d < 1.2) continue; say(v.id, 'a stay through something solid', `${n}: ${p.key} / ${p.name} at [${pt.toArray().map(q => q.toFixed(1))}]`); break; } });
        }
        for (const [k, [pairs, inch]] of Object.entries(BS)) {
          const o = backs[k], i = +k[0]; if (!o) { say(v.id, 'recorded backstays not built', k); continue; }
          const U = o.userData.standingBackstays, L = legs(o), hw = L[0][0].hw; if (U.list.length !== pairs * 2) say(v.id, 'backstays miscounted', `${k}: ${U.list.length}, ${pairs * 2} in the table`);
          if (inch && Math.abs(hw * 2 * Math.PI / 0.0254 - inch) > 0.05) say(v.id, 'a stay off its recorded size', `backstays ${k}: ${(hw * 2 * Math.PI / 0.0254).toFixed(2)} in round, Steel's ${inch}`);
          const starts = L.filter(q => q[0].m.y > q[1].m.y && !L.some(w => w !== q && w[1].m.distanceTo(q[0].m) < 1e-3));
          for (const [a] of starts) { headOn('backstay ' + k, i, U.from, a.m.clone().setZ(0)); if (Math.abs(a.m.z) > rMax) say(v.id, 'a stay off its masthead', `backstay ${k}: ${a.m.z.toFixed(2)} m out`); }
          const C = chans.filter(c => c.userData.mast === i), ax = axisAt(i, (segsOf[i] || [{}])[0].footY + 2);
          const A = o.geometry.attributes.position; if (fitD.length < 4) say(v.id, 'backstays with no deadeyes', k);
          for (const b of U.list) { const lo = new THREE.Vector3(...b.lo); if (!fitD.some(d => d.distanceTo(lo) < 0.01)) { say(v.id, 'backstays with no deadeyes', `${k}: none at [${b.lo}]`); break; }
            if (ax && lo.x < ax.x + 0.5) say(v.id, 'a backstay not abaft its mast', `${k}: x ${lo.x.toFixed(2)}`);
            const h = cast(lo.clone().add(new THREE.Vector3(0, 0.5, 0)), lo.clone().add(new THREE.Vector3(0, -0.6, 0)), C.map(c => [c, { key: 'channel' }])).sort((p, q) => q[2].y - p[2].y)[0];
            if (!h || Math.abs(lo.y - b.rd - h[2].y) > 0.06) { say(v.id, 'a backstay off its channel', `${k}: ${h ? (lo.y - b.rd - h[2].y).toFixed(3) + ' m over it' : 'no channel under it'} at x ${lo.x.toFixed(2)}`); break; }
            if (new THREE.Vector3(...b.pts[b.pts.length - 1]).distanceTo(lo) > 3 * b.rd + 0.4) { say(v.id, 'a backstay off its deadeyes', `${k}: its foot is ${new THREE.Vector3(...b.pts[b.pts.length - 1]).distanceTo(lo).toFixed(2)} m from its lower deadeye`); break; }
            if (!L.some(q => q[1].m.distanceTo(new THREE.Vector3(...b.pts[b.pts.length - 1])) < 0.01)) { say(v.id, 'a backstay made fast to nothing', `${k}: no rope ends at [${b.pts[b.pts.length - 1]}]`); break; } }
          for (const [a, b] of L) { const bad = cast(a.m, b.m, solid).filter(h => !/^(mast|rail|roundhouse|block|bulwarkStanchion|forecast|planking|deadeye)$/.test(h[0].key))[0]; if (bad) { say(v.id, 'a stay through something solid', `backstay ${k}: ${bad[0].key} / ${bad[0].name} at [${bad[2].toArray().map(q => q.toFixed(1))}]`); break; } }
        }
      }
    }
