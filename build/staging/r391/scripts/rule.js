    /* ── A-SPARS (round 391): THE 74'S MASTS AND YARDS ARE STEEL'S, ONE BY ONE. Until r391 they were carried by rule from the
       hull's length and breadth, and the mizen's yards by the main mast's rule: its crossjack was 24.6 m where Steel's is 18.9.
       The rule's own copy of p. 49 (Mastmaking, 1794): each mast's length and diameter, each yard's. It reads the built meshes:
       a section's length and its radius at p. 16's quarters, a yard's length and its radius at p. 46's, and the height of the
       step over the rabbet, from the lower mast's head, its length and the water. A two-decker with Steel's sheer and no table
       of spars is convicted, and so is a mizen mast whose head stands over the main's. */
    {
      const IN = 0.0254, steel74 = H.gunDecks === 2 && H.sheerTable && (H.masts || []).filter(m => m.rig === 'square').length === 3;
      if (steel74 && !H.sparTable) say(v.id, "a ship with Steel's sheer and no table of spars", 'hull.sparTable is absent; p. 49 of the Mastmaking gives every mast and yard');
      if (steel74) {
        /* length (in) and diameter (in): lower, topmast, topgallant; then the yards; then the step over the rabbet (in) */
        const W = [{ m: [[1182, 32.75], [704, 19.75], [352, 9.75]], y: [[1020, 20], [744, 13], [486, 8.25]], st: 50.2 + 17 + 14, rate: [5, 4, 3.5] },
                   { m: [[1332, 37], [792, 19.75], [396, 11.25]], y: [[1164, 23], [840, 15], [558, 9.5]], st: 22.35 + 17 + 17, rate: [5, 4, 3.5] },
                   { m: [[1140, 22.25], [588, 13.5], [294, 8.125]], y: [[744, 13], [564, 9.75], [378, 6.375]], st: 54.8 + 17 + 17, rate: [4, 3.5, 3.5] }];
        const segs = [{}, {}, {}], yards = [];
        g.traverse(o => { if (!o.isMesh) return; const s = o.userData.seg; if (s && segs[s.mi] && !segs[s.mi][s.si] && o.userData.sparRow) segs[s.mi][s.si] = o;
          else if (s && segs[s.mi] && !segs[s.mi][s.si]) segs[s.mi][s.si] = o;
          const p = o.userData.part; if (p && p.key === 'yard' && o.userData.slung) yards.push(o); });
        /* radius by share of a spar's own length, off its rings */
        const rings = o => { const a = o.geometry.attributes.position, R = new Map(); let lo = Infinity, hi = -Infinity;
          for (let i = 0; i < a.count; i++) { const y = a.getY(i); lo = Math.min(lo, y); hi = Math.max(hi, y); const k = Math.round(y * 1000); R.set(k, Math.max(R.get(k) || 0, Math.hypot(a.getX(i), a.getZ(i)))); }
          const L = [...R].map(([k, r]) => [k / 1000, r]).sort((p, q) => p[0] - q[0]);
          return { lo, hi, at: y => { for (let i = 1; i < L.length; i++) if (y <= L[i][0] + 1e-6) { const f = Math.max(0, Math.min(1, (y - L[i - 1][0]) / Math.max(1e-6, L[i][0] - L[i - 1][0]))); return L[i - 1][1] + (L[i][1] - L[i - 1][1]) * f; } return L[L.length - 1][1]; } }; };
        const water = 18 * 12 + 4, NAME = ['lower mast', 'topmast', 'topgallant mast'], MN = ['fore', 'main', 'mizen'], YN = ['lower yard', 'topsail yard', 'topgallant yard'];
        let heads = [];
        W.forEach((w, mi) => {
          w.m.forEach(([len, dia], si) => {
            const o = segs[mi][si], at = `${MN[mi]} ${NAME[si]}`; if (!o) { say(v.id, 'a mast of the table not built', at); return; }
            const s = o.userData.seg, R = rings(o), span = s.headY - s.footY, cos = Math.cos(s.rakeDeg * Math.PI / 180);
            const head = (si === 0 ? len : len) * w.rate[si] / 36 * IN;          // the head's length
            if (si === 0) { heads[mi] = s.headY;
              const step = (s.headY - len * IN) / IN + water;                      // the heel's height over the rabbet
              if (Math.abs(step - w.st) > 1) say(v.id, "a lower mast's heel off its step", `${at}: a mast of ${(len * IN).toFixed(2)} m with its head at ${s.headY.toFixed(2)} m has its heel ${step.toFixed(1)} in over the rabbet; the step is ${w.st.toFixed(1)} in over it`);
            } else if (Math.abs(span - len * IN) > 0.03) say(v.id, "a mast off the table's length", `${at}: ${span.toFixed(2)} m, p. 49 gives ${(len * IN).toFixed(2)}`);
            /* p. 16's quarters, from the partners (or the cap under it) to the foot of the head */
            const fromM = si === 0 ? 0 : 1.2 * w.m[si - 1][0] * w.rate[si - 1] / 36 * IN, r = dia * IN / 2, y0 = R.lo, K = (R.hi - R.lo) / span;
            const F = si === 0 ? [[0, 1], [0.25, 60 / 61], [0.5, 14 / 15], [0.75, 6 / 7], [1, 3 / 4]] : [[0, 1], [0.25, 60 / 61], [0.5, 14 / 15], [0.75, 6 / 7], [1, 9 / 13]];
            for (const [q, k] of F) { const h = fromM + (span - head - fromM) * q, got = R.at(y0 + h * K);
              if (Math.abs(got - r * k) > 0.006) { say(v.id, "a mast off the table's diameter", `${at}: ${(got * 200).toFixed(1)} cm through at quarter ${q * 4}, p. 16 gives ${(r * k * 200).toFixed(1)}`); break; } }
            const top = R.at(R.hi), kT = si === 0 ? 5 / 8 : 6 / 11; if (Math.abs(top - r * kT) > 0.006) say(v.id, "a masthead off the table's diameter", `${at}: ${(top * 200).toFixed(1)} cm, p. 16 gives ${(r * kT * 200).toFixed(1)}`);
          });
          const own = yards.filter(o => o.userData.slung.mastX !== undefined && Math.abs(o.userData.slung.mastX - (segs[mi][0] ? segs[mi][0].userData.seg.footX : 1e9)) < 0.5)
            .sort((a, b) => a.getWorldPosition(new THREE.Vector3()).y - b.getWorldPosition(new THREE.Vector3()).y);
          w.y.forEach(([len, dia], k) => { const o = own[k], at = `${MN[mi]} ${YN[k]}`; if (!o) { say(v.id, 'a yard of the table not crossed', at); return; }
            const R = rings(o), L = R.hi - R.lo;
            if (Math.abs(L - len * IN) > 0.03) say(v.id, "a yard off the table's length", `${at}: ${L.toFixed(2)} m, p. 49 gives ${(len * IN).toFixed(2)}`);
            for (const [q, kk] of [[0, 1], [0.25, 30 / 31], [0.5, 7 / 8], [0.75, 0.7], [1, 3 / 7]]) for (const sg of [-1, 1]) { const got = R.at(sg * q * L / 2), wt = dia * IN / 2 * kk;
              if (Math.abs(got - wt) > 0.005) { say(v.id, "a yard off the table's diameter", `${at}: ${(got * 200).toFixed(1)} cm through at quarter ${q * 4}, p. 46 gives ${(wt * 200).toFixed(1)}`); return; } } });
        });
        if (heads[2] > heads[1] - 1) say(v.id, "a mizen mast with its head over the main's", `${heads[2].toFixed(2)} m against ${heads[1].toFixed(2)} m over the water`);
      }
    }
    /* ── A-STAYSAIL-ON (round 391): A STAYSAIL THE RECORD BENDS TO A STANDING STAY HANGS ON IT. The built cloth's nearest
       corner to the stay's lower end and its head are within 0.2 m of the built rope, and the cloth is not a sliver: its
       stay rises at least 0.35 m in each metre. At r390 the mizen's upper staysail hung on a stay that rose 0.28 and, with
       Steel's masts, 0.14, from a class height on the one mast to a class height on the other. Every staysail in a
       table-rigged ship is measured for the rise. */
    {
      g.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), st = {}, cl = [], V = new THREE.Vector3();
      g.traverse(o => { if (!o.isMesh) return; if (o.userData.standingStay) st[o.userData.standingStay.name] = o.userData.standingStay; if (o.userData.staysailOn) cl.push(o);
        if (H.sparTable && o.userData.staysail) { const F = o.userData.staysail, A = o.geometry.attributes.position, b = new THREE.Box3().setFromObject(o), run = b.max.x - b.min.x; if ((F.hiY - F.loY) / run < 0.35) say(v.id, 'a staysail on a stay too flat to set it', `mast ${F.mi}, staysail ${F.k}: ${((F.hiY - F.loY) / run).toFixed(2)} m in the metre`); } });
      (H.masts || []).forEach((mk, mi) => (mk.staysailOn || []).forEach((nm, k) => {
        const o = cl.find(c => c.userData.staysailOn.mi === mi && c.userData.staysailOn.k === k), s = st[nm];
        if (!o || !s) { say(v.id, 'a staysail of the record not bent to its stay', `mast ${mi}, ${nm}: ${!s ? 'no such stay built' : 'no cloth built'}`); return; }
        const A = new THREE.Vector3(...s.pts[0]), B = new THREE.Vector3(...s.pts[1]), L = new THREE.Line3(A, B), Q = new THREE.Vector3(), M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), P = [];
        const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) P.push(new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(M));
        const near = P.filter(p => L.closestPointToPoint(p, true, Q).distanceTo(p) < 0.2), ts = near.map(p => L.closestPointToPointParameter(p, true)), lo = Math.min(...ts), hi = Math.max(...ts);
        if (!near.length || hi - lo < 0.6) say(v.id, 'a staysail hanging off its stay', `mast ${mi}, ${nm}: ${near.length ? ((hi - lo) * 100).toFixed(0) + '% of the stay' : 'none of the cloth'} lies along the rope`);
        if ((A.y - B.y) / Math.hypot(A.x - B.x, A.z - B.z) < 0.35) say(v.id, 'a staysail on a stay too flat to set it', `mast ${mi}, ${nm}`);
      }));
    }
