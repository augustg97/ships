      /* ── A-SPRIT (round 390): THE BOWSPRIT, THE JIB-BOOM AND THEIR ROPES. The rule's own copy of Steel: Mastmaking (1794), p. 49,
         the 74 of 1799 tons, for the spars; the Table of Rigging (1806), 110 to 74 guns, for the ropes. Read off the built
         meshes: each spar's length, its diameters, its line, what it lies on; the cap round both; each rope's round and
         both its ends; nothing solid in a rope's way; the hearts; the jib's tack; the fore tack at the boomkin's end; the
         boomkin's figure against the built fore yard. The spritsail yard's lifts and the bees' own sizes are not tested.
         SILENCE: a swept stem with a recorded stive and no spritGear is convicted. */
      if (H.stem && H.stem.form === 'swept' && H.bowspritStiveIn && !H.spritGear) say(v.id, 'a bowsprit with no table', 'hull.stem swept, hull.bowspritStiveIn, and no hull.spritGear');
      if (H.spritGear) {
        const IN = 0.0254, bad = (n, w) => say(v.id, n, w), far = (a, b, t) => !(Math.abs(a - b) <= t);
        const pOf = o => { for (let q = o; q; q = q.parent) if (q.userData && q.userData.part) return q.userData.part; return null; };
        const ptsOf = o => { const a = o.geometry.attributes.position, M = new THREE.Matrix4().multiplyMatrices(invS, o.matrixWorld), out = []; for (let i = 0; i < a.count; i++) out.push(new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(M)); return out; };
        const part = {}, sprits = [], hearts = [], solid = [], side = [], tris = [], tacks = []; let knee = null;
        g.traverse(o => { if (!o.isMesh || !o.geometry.attributes.position) return; const p = pOf(o); if (!p) return;
          const d = o.userData.spritPart; if (d) (part[d.kind] = part[d.kind] || []).push({ d, o, V: ptsOf(o) });
          if (o.userData.spritFit === 'heart') hearts.push(o);
          if (p.key === 'bowsprit') sprits.push(ptsOf(o));
          if (o.userData.headPart && o.userData.headPart.kind === 'knee') knee = o;
          if (p.key === 'tack') tacks.push(...ptsOf(o));
          if (o.userData.kind === 'tri' && p.key === 'sail') tris.push(ptsOf(o));
          if (p.key === 'planking' || p.key === 'wale') side.push(o);
          if (/^(head|headCheek|planking|wale|hawse|cathead|rail|forecast|channel|figurehead)$/.test(p.key) && !(o.userData.headPart && o.userData.headPart.kind === 'gammoning')) solid.push([o, p]); });
        const st = Math.asin(16 / 36), X0 = H.stem.fpX - 14 * IN, Y0 = (35.75 - 18 - 4 / 12) * 0.3048 + 35 * IN / 2 / Math.cos(st);
        const sOf = q => -(q.x - X0) * Math.cos(st) + (q.y - Y0) * Math.sin(st), nOf = q => (q.x - X0) * Math.sin(st) + (q.y - Y0) * Math.cos(st);
        const span = (V, f) => { let a = Infinity, b = -Infinity; for (const q of V) { const k = f(q); if (k < a) a = k; if (k > b) b = k; } return [a, b]; };
        const T0 = 67.5 * 0.3048, bed = 0.3 * T0 + 6 * IN, len = T0 - bed, at = (s, n, z) => new THREE.Vector3(X0 - Math.cos(st) * s + Math.sin(st) * n, Y0 + Math.sin(st) * s + Math.cos(st) * n, z || 0);
        const Rs = s => { const P = [1, 60 / 61, 11 / 12, 4 / 5, 5 / 9], t = Math.max(0, Math.min(3.9999, s / len * 4)), i = Math.floor(t); return 35 * IN / 2 * (P[i] + (P[i + 1] - P[i]) * (t - i)); };
        /* the bowsprit */
        { const all = [].concat(...sprits), e = span(all, sOf); if (far(e[1], len, 0.05) || far(e[0], -bed, 0.05)) bad('a bowsprit off its length', `from ${e[0].toFixed(2)} to ${e[1].toFixed(2)} m along its line from the stem's head; Steel's 67 ft 6 in is ${(-bed).toFixed(2)} to ${len.toFixed(2)}`);
          for (const s of [0, len / 4, len / 2, len * 3 / 4, len]) { const r = Math.max(...all.filter(q => Math.abs(sOf(q) - s) < 0.02).map(q => Math.abs(q.z)), 0); if (far(r, Rs(s), 0.02)) bad('a bowsprit off its diameter', `${(2 * r / IN).toFixed(1)} in at ${s.toFixed(1)} m, Steel's ${(2 * Rs(s) / IN).toFixed(1)}`); } }
        const need = { jibBoom: 1, saddle: 1, cap: 1, bee: 2, spritsailYard: 1, bobstay: 2, shroud: 4, guy: 2, guyFall: 2, martingale: 1, martingaleStay: 1, lift: 2, standingLift: 2 };
        for (const k of Object.keys(need)) if ((part[k] || []).length !== need[k]) bad("a piece of the bowsprit's gear missing", `${k}: ${(part[k] || []).length} drawn, ${need[k]} wanted`);
        if (hearts.length !== 12) bad("a piece of the bowsprit's gear missing", `${hearts.length} hearts, 12 wanted`);
        for (const h of hearts) { const b = new THREE.Box3().setFromBufferAttribute(h.geometry.attributes.position); if (far(b.max.x - b.min.x, 14 * IN, 0.02)) { bad('a heart off its size', `${((b.max.x - b.min.x) / IN).toFixed(1)} in, the table's 14`); break; } }
        if (Object.keys(need).every(k => (part[k] || []).length === need[k])) {
          const JB = part.jibBoom[0].V, e = span(JB, sOf), L = 50.3333 * 0.3048, mid = s => { const V = JB.filter(q => Math.abs(sOf(q) - s) < 0.35); return { n: (span(V, nOf)[0] + span(V, nOf)[1]) / 2, r: Math.max(...V.map(q => Math.abs(q.z))) }; };
          if (far(e[1] - e[0], L, 0.05)) bad('a jib-boom off its length', `${((e[1] - e[0]) / 0.3048).toFixed(2)} ft, Steel's 50 ft 4 in`);
          if (far(e[0], len - L / 3, 0.06)) bad('a jib-boom off its place', `its heel is ${(len - e[0]).toFixed(2)} m within the bowsprit's end, a third of its length is ${(L / 3).toFixed(2)}`);
          const a = mid(e[0] + 0.5), c = mid(len), z = mid(e[1] - 0.2);
          if (far(a.r * 2, 14.5 * IN, 0.02) || far(c.r * 2, 14.5 * IN, 0.02)) bad('a jib-boom off its diameter', `${(a.r * 2 / IN).toFixed(1)} and ${(c.r * 2 / IN).toFixed(1)} in, Steel's 14 1/2`);
          if (far(z.r * 2, 14.5 * IN * 2 / 3, 0.02)) bad('a jib-boom off its diameter', `${(z.r * 2 / IN).toFixed(1)} in at the end, Steel's two thirds of 14 1/2`);
          if (far(a.n, z.n, 0.05)) bad("a jib-boom off the bowsprit's line", `${a.n.toFixed(2)} over it at the heel and ${z.n.toFixed(2)} at the end`);
          const rest = a.n - a.r - Rs(e[0] + 0.5); if (!(rest > -0.02 && rest < 0.12)) bad('a jib-boom with its heel on nothing', `${rest.toFixed(3)} m over the bowsprit`);
          const sd = span(part.saddle[0].V, nOf); if (sd[1] < a.n - a.r - 0.01 || sd[0] > Rs(e[0] + 0.3)) bad('a jib-boom with its heel on nothing', `the saddle runs from ${sd[0].toFixed(2)} to ${sd[1].toFixed(2)} over the line`);
          const cp = new THREE.Box3().setFromPoints(part.cap[0].V), xc = cp.getCenter(new THREE.Vector3()).x, onX = n => { const s = (X0 + Math.sin(st) * n - xc) / Math.cos(st); return at(s, n); }, tn = onX(0), jc = onX(c.n); if (!cp.containsPoint(tn) || !cp.containsPoint(jc) || cp.max.y < jc.y + c.r || cp.min.y > tn.y - Rs(len) * 0.8) bad('a bowsprit cap off its spars', `from y ${cp.min.y.toFixed(2)} to ${cp.max.y.toFixed(2)}; the boom passes at ${jc.y.toFixed(2)} and the bowsprit ends at ${tn.y.toFixed(2)}`);
          if (far(cp.max.y - cp.min.y, 5 * 14.5 * IN, 0.03)) bad('a bowsprit cap off its size', `${(cp.max.y - cp.min.y).toFixed(2)} m long, Steel's five diameters of the boom are ${(72.5 * IN).toFixed(2)}`);
          for (const b of part.bee) { const bs = span(b.V, sOf); if (far(bs[1] - bs[0], 2.25 * 35 * IN, 0.25)) bad('a bee off its length', `${(bs[1] - bs[0]).toFixed(2)} m`); }
          const Y = part.spritsailYard[0].V, yz = span(Y, q => q.z), yb = new THREE.Box3().setFromPoints(Y), yc = yb.getCenter(new THREE.Vector3()), yr = (yb.max.x - yb.min.x) / 2;
          if (far(yz[1] - yz[0], 62 * 0.3048, 0.05) || far(yr * 2, 13 * IN, 0.02)) bad('a spritsail yard off its size', `${((yz[1] - yz[0]) / 0.3048).toFixed(1)} ft by ${(2 * yr / IN).toFixed(1)} in, Steel's 62 ft 0 in by 13`);
          if (far(sOf(yc), len - T0 / 5, 0.15)) bad('a spritsail yard off its place', `${(len - sOf(yc)).toFixed(2)} m within the end, a fifth of the bowsprit's length is ${(T0 / 5).toFixed(2)}`);
          const under = -nOf(yc) - yr - Rs(sOf(yc)); if (!(under > 0 && under < 0.15)) bad('a spritsail yard not slung under the bowsprit', `${under.toFixed(3)} m under it`);
          /* the ropes, from their own vertices */
          const legs = o => { const A = o.geometry.attributes.position, M = new THREE.Matrix4().multiplyMatrices(invS, o.matrixWorld), out = []; for (let k = 0; k < A.count; k += 8) out.push([k, k + 4].map(q => { const m = new THREE.Vector3(), W = []; for (let j = q; j < q + 4; j++) { const w = new THREE.Vector3().fromBufferAttribute(A, j).applyMatrix4(M); W.push(w); m.add(w); } return { m: m.multiplyScalar(0.25), c: W[0].distanceTo(W[1]) * Math.PI / IN }; })); return out; };
          const cast = (a, b, list, m0, m1) => { const A = a.clone().applyMatrix4(g.matrixWorld), B = b.clone().applyMatrix4(g.matrixWorld), d = B.clone().sub(A), L = d.length(); d.normalize(); const rc = new THREE.Raycaster(A.addScaledVector(d, m0), d, 0, L - m0 - m1); for (const [o, p] of list) { const s = o.material.side; o.material.side = THREE.DoubleSide; const h = rc.intersectObject(o, false); o.material.side = s; if (h.length) return [p.key, h[0].point.clone().applyMatrix4(invS)]; } return null; };
          const round = (k, c, want) => { if (far(c, want, 0.06)) bad("a rope of the bowsprit's off its size", `${k}: ${c.toFixed(2)} in round, the table's ${want}`); };
          const clear = (k, a, b, m0, m1) => { const h = cast(a, b, solid, m0, m1); if (h) bad("a rope of the bowsprit's through something solid", `${k}: ${h[0]} at [${h[1].toArray().map(q => q.toFixed(1))}]`); };
          const atSprit = (k, p) => { const hs = hearts.map(h => new THREE.Vector3().setFromMatrixPosition(h.matrixWorld).applyMatrix4(invS)), s = sOf(p); if (!hs.some(h => h.distanceTo(p) < 0.36)) bad("a rope of the bowsprit's with no heart", k); if (!hs.some(h => h.distanceTo(p) < 1.6 && Math.hypot(nOf(h), h.z) < Rs(sOf(h)) + 0.4)) bad("a rope of the bowsprit's that does not reach it", `${k}: ends at ${s.toFixed(2)} m out`); };
          const kb = knee ? new THREE.Box3().setFromPoints(ptsOf(knee)) : null;
          for (const B of part.bobstay) { const Q = legs(B.o); if (Q.length !== 2) bad('a bobstay that is not double', `${Q.length} parts`);
            for (const [p, q] of Q) { round('bobstay', p.c, 8); atSprit('bobstay', p.m); clear('bobstay', p.m, q.m, 0.05, 0.05);
              const h = knee && cast(q.m.clone().setZ(q.m.z < 0 ? -1 : 1), q.m.clone().setZ(0), [[knee, { key: 'knee' }]], 0, 0); if (!h || Math.abs(h[1].z - q.m.z) > 0.12) bad('a bobstay off the knee of the head', `its lower end is ${h ? Math.abs(h[1].z - q.m.z).toFixed(2) + " m off the knee's side" : 'not beside it'}`); } }
          for (const B of part.shroud) { const [p, q] = legs(B.o)[0]; round('bowsprit shroud', p.c, 8); atSprit('bowsprit shroud', p.m); clear('bowsprit shroud', p.m, q.m, 0.05, 0.12);
            const h = cast(q.m.clone().setZ(q.m.z * 2), q.m.clone().setZ(0), side.map(o => [o, { key: 'side' }]), 0, 0); if (!h || Math.abs(Math.abs(h[1].z) - Math.abs(q.m.z)) > 0.12) bad('a bowsprit shroud with no bolt in the side', `its lower end is ${h ? Math.abs(Math.abs(h[1].z) - Math.abs(q.m.z)).toFixed(2) + ' m off it' : 'beside nothing'}`);
            if (!(q.m.y > 1.2 && q.m.y < 1.95)) bad('a bowsprit shroud off the bends', `its bolt is at y ${q.m.y.toFixed(2)}; the wale runs from 1.26 to 1.90`); }
          const endOn = (k, p) => { const s = sOf(p), d = Math.hypot(nOf(p) - a.n, p.z); if (far(s, e[1], 1.2) || d > 0.35) bad("a rope that misses the jib-boom's end", `${k}: ${(e[1] - s).toFixed(2)} m within it, ${d.toFixed(2)} off its line`); };
          for (const G of part.guy) { const Q = legs(G.o); round('jib-boom guy', Q[0][0].c, 4.5); endOn('jib-boom guy', Q[0][0].m); const t = Q[0][1].m, dy = Math.hypot(t.x - yc.x, t.y - yc.y); if (dy > 0.3 || far(Math.abs(t.z), 62 * 0.3048 / 4, 0.4)) bad('a jib-boom guy off the spritsail yard', `${dy.toFixed(2)} m off it, ${Math.abs(t.z).toFixed(2)} m out`);
            const F = part.guyFall.find(f => f.d.sgn === G.d.sgn), Z = F && legs(F.o)[0][1].m; if (Z) { const h = cast(Z.clone().setZ(Z.z * 2), Z.clone().setZ(0), side.map(o => [o, { key: 'side' }]), 0, 0); if (!h || Math.abs(Math.abs(h[1].z) - Math.abs(Z.z)) > 0.35) bad('a jib-boom guy made fast to nothing', `its tackle ends ${h ? Math.abs(Math.abs(h[1].z) - Math.abs(Z.z)).toFixed(2) + ' m off the side' : 'beside nothing'}`); clear('jib-boom guy', Q[Q.length - 1][0].m, Z, 0.1, 0.15); } }
          { const Q = legs(part.martingaleStay[0].o), M = new THREE.Box3().setFromPoints(part.martingale[0].V); endOn('martingale stay', Q[0][0].m); if (Q[0][1].m.distanceTo(new THREE.Vector3(M.getCenter(new THREE.Vector3()).x, M.min.y, 0)) > 0.2) bad("a martingale stay off the martingale's end", ''); if (M.max.y < cp.min.y || M.min.x > cp.max.x || M.max.x < cp.min.x - 0.2) bad('a martingale off the cap', `its top at y ${M.max.y.toFixed(2)}, the cap from ${cp.min.y.toFixed(2)}`); clear('martingale stay', Q[1][0].m, Q[1][1].m, 0.05, 0.05); }
          { const lo = tris.map(V => V.reduce((m, q) => q.x < m.x ? q : m, V[0])).sort((p, q) => p.x - q.x)[0]; if (tris.length && (far(sOf(lo), e[1], 2.0) || far(nOf(lo), a.n, 0.6))) bad("a jib tacked off the jib-boom's end", `${(e[1] - sOf(lo)).toFixed(2)} m within it, ${(nOf(lo) - a.n).toFixed(2)} off its line`); }
          /* the boomkin and the fore tack */
          const bk = []; let yard = null; g.traverse(o => { if (!o.isMesh) return; if (o.userData.headPart && o.userData.headPart.kind === 'boomkin') bk.push(ptsOf(o)); const p = pOf(o); if (p && p.key === 'yard') { const V = ptsOf(o), b = new THREE.Box3().setFromPoints(V); if (b.max.y < 20 && b.max.x < -10) yard = Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) / 2; } });
          if (yard && far(H.headTable.foreYardHalfM, yard, 0.25)) bad("a boomkin off the fore yard's length", `half the yard is ${yard.toFixed(2)} m, the record has ${H.headTable.foreYardHalfM}`);
          if (tacks.length) for (const V of bk) { const t = V.reduce((m, q) => q.x < m.x ? q : m, V[0]), d = Math.min(...tacks.map(q => q.distanceTo(t))); if (d > 0.8) bad('a fore tack that misses its boomkin', `${d.toFixed(2)} m from the ${sideOf(t.z)} boomkin's end`); }
        }
      }
