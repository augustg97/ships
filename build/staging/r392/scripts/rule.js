    /* ── A-STAYSAIL-CUT (round 392): THE 74'S STAYSAILS AND JIB ARE STEEL'S, SAIL BY SAIL. Until r392 each was a triangle
       with its clew at a class point: the jib had 65 square metres where Steel's has 214, and the five staysails he cuts with a bunt
       had none. The rule's own copy of the Sail-making's pp. 107 to 116, for a 20-gun ship: the yards in the leech and the
       bunt, the cloths in the foot, the cloths gored; and the Mastmaking's lengths for both ships. It reads the built
       cloth's four corners: the leech, bunt and foot, the foot square to the leech, the nock and the peek on the stay, the
       nock abaft the stay's foot; no two of them cross; no cloth passes through a mast, a yard, a top, the hull or another
       sail; and each has its halyard, its tack and its lee sheet, each starting at its own corner and ending on something. */
    if (H.gunDecks === 2 && H.sparTable) {
      if (!H.staysails) say(v.id, "a ship with Steel's spars and no cut for her staysails", 'hull.staysails is absent; the Sail-making, pp. 107 to 116');
      const W = { 'Main topmast staysail': [18, 7, 19, 2, 792 / 518], 'Middle staysail': [10.25, 4.25, 16, 0, 396 / 259], 'Main topgallant staysail': [10.5, 2.5, 13, 0, 396 / 259],
        'Mizen staysail': [9, 5, 15, 2, 1.18], 'Mizen topmast staysail': [10.5, 3, 12, 1, 588 / 389], 'Fore topmast staysail': [12, 0, 14, 0, 704 / 460], 'Jib': [18, 0, 19, 0, 704 / 460] };
      g.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), pOf = o => { for (let q = o; q; q = q.parent) if (q.userData && q.userData.part) return q.userData.part; return null; };
      const cl = {}, solid = [], gear = [], stays = {}, any = [];
      g.traverse(o => { if (!o.isMesh) return; const p = pOf(o), u = o.userData; if (u.standingStay) stays[u.standingStay.name] = u.standingStay.pts; if (u.staysailStay) stays[u.staysailStay.name] = u.staysailStay.pts;
        if (!p) return; any.push([o, p]);
        if (u.staysailOn && u.kind !== 'furl') cl[p.name] = o; else if (u.staysailGear) gear.push(u.staysailGear);
        else if (['mast', 'yard', 'top', 'planking', 'deck', 'sail', 'gaff', 'boom', 'boat'].includes(p.key)) solid.push([o, p]); });
      const rc = new THREE.Raycaster(), cross = (a, b, m) => { const d = b.clone().sub(a), L = d.length(); if (L < 1e-6) return false; rc.set(a, d.divideScalar(L)); rc.near = 0; rc.far = L; const s = m.material.side; m.material.side = THREE.DoubleSide; const h = rc.intersectObject(m, false); m.material.side = s; return h.length ? h[0].point : false; };
      const onLine = (p, P) => { const A = new THREE.Vector3(...P[0]), B = new THREE.Vector3(...P[1]); return new THREE.Line3(A, B).closestPointToPoint(p, true, new THREE.Vector3()).distanceTo(p); };
      const names = Object.keys(W), grid = {};
      if (H.staysails) for (const n of names) {
        const o = cl[n]; if (!o) { say(v.id, "a staysail of Steel's not set", n); continue; }
        const M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), a = o.geometry.attributes.position, row = Math.round(Math.sqrt(a.count)), P = []; for (let i = 0; i < a.count; i++) P.push(new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(M));
        grid[n] = { P, row, o };
        const quad = o.userData.kind === 'quad', [ly, by, ft, gd, k] = W[n], Y = 0.9144 * k, c = 23 * 0.0254 * k;
        if (quad !== by > 0) { say(v.id, 'a staysail with the wrong number of corners', `${n}: Steel ${by > 0 ? 'cuts it with a bunt' : 'cuts it three-cornered'}`); continue; }
        const K = quad ? { tack: P[0], nock: P[row - 1], peek: P[row * row - 1], clew: P[row * (row - 1)] } : { tack: P[row - 1], nock: P[row - 1], peek: P[0], clew: P[row * (row - 1)] };
        grid[n].K = K;
        const gore = n === 'Jib' ? 3 * 19 * 0.0254 * k : 0;
        for (const [what, got, want] of [['leech', K.peek.distanceTo(K.clew), ly * Y], ['foot', K.tack.distanceTo(K.clew), Math.hypot(ft * c, gore)], ['bunt', K.tack.distanceTo(K.nock), Math.hypot(by * Y, gd * c)], ['stay edge', K.nock.distanceTo(K.peek), Math.hypot((ft - gd) * c, (ly - by) * Y + gore)]])
          if (Math.abs(got - want) > 0.05) say(v.id, "a staysail off Steel's cut", `${n}: its ${what} is ${got.toFixed(2)} m, his figures give ${want.toFixed(2)}`);
        const S1 = stays[H.staysails && (n === 'Jib' ? 'Jib stay' : n === 'Fore topmast staysail' ? 'Fore topmast staysail stay' : n === 'Mizen staysail' ? 'Mizen stay' : n === 'Mizen topmast staysail' ? 'Mizen topmast stay' : n === 'Main topmast staysail' ? 'Main topmast preventer stay' : n + ' stay')];
        if (!S1) say(v.id, 'a staysail with no stay', n);
        else { for (const e of ['nock', 'peek']) if (onLine(K[e], S1) > 0.25) say(v.id, 'a staysail off its stay', `${n}: its ${e} is ${onLine(K[e], S1).toFixed(2)} m from the rope`);
          if (K.peek.y < K.nock.y) say(v.id, 'a staysail upside down', n); }
        if (K.clew.z < 0.3) say(v.id, "a staysail's clew not to leeward", `${n}: z ${K.clew.z.toFixed(2)}`);
        /* through something */
        const T = {}; for (let i = 1; i < row; i += 2) for (let j = 1; j < row; j += 2) for (const q of [i * row + j - 1, (i - 1) * row + j]) for (const [m, p] of solid) { const h = cross(P[i * row + j], P[q], m); if (h) { const t = T[p.key] = T[p.key] || [0, h, p.name]; t[0]++; } }
        for (const t in T) if (T[t][0] > 2) say(v.id, 'a staysail through something', `${n}: through the ${T[t][2]} at ${T[t][1].toArray().map(x => x.toFixed(1))}, ${T[t][0]} edges`);
        /* its gear */
        const want = n === 'Jib' || n === 'Fore topmast staysail' ? ['sheet'] : ['halyard', 'tack', 'sheet'];
        for (const kind of want) { const G = gear.find(q => q.name === n && q.kind === kind); if (!G) { say(v.id, 'a staysail without its gear', `${n}: no ${kind}`); continue; }
          const at = K[kind === 'halyard' ? 'peek' : kind === 'tack' ? 'tack' : 'clew'];
          for (const [a0, b0] of G.segs) { const A = new THREE.Vector3(...a0), B = new THREE.Vector3(...b0);
            if (A.distanceTo(at) > 0.1) say(v.id, "a staysail's rope off its corner", `${n}: the ${kind} starts ${A.distanceTo(at).toFixed(2)} m from it`);
            if (kind === 'sheet' || kind === 'tack') { let near = 9; for (const [m, p] of any) { if (p.key === 'staysailGear' || p.key === 'sail') continue; const bb = new THREE.Box3().setFromObject(m); if (bb.distanceToPoint(B) > 0.6) continue; const A2 = m.geometry.attributes.position, ix = m.geometry.index, N = ix ? ix.count : A2.count, tri = new THREE.Triangle(), q = new THREE.Vector3(); for (let t = 0; t + 2 < N; t += 3) { tri.a.fromBufferAttribute(A2, ix ? ix.getX(t) : t).applyMatrix4(m.matrixWorld); tri.b.fromBufferAttribute(A2, ix ? ix.getX(t + 1) : t + 1).applyMatrix4(m.matrixWorld); tri.c.fromBufferAttribute(A2, ix ? ix.getX(t + 2) : t + 2).applyMatrix4(m.matrixWorld); tri.closestPointToPoint(B, q); near = Math.min(near, q.distanceTo(B)); } }
              if (near > 0.45) say(v.id, "a staysail's rope ending on nothing", `${n}: the ${kind} ends at ${B.toArray().map(x => x.toFixed(1))}, ${near.toFixed(2)} m or more from any part`); } } }
      }
      for (const n of names) for (const m of names) { if (n === m || !grid[n] || !grid[m]) continue; const { P, row } = grid[n]; let c = 0, at; for (let i = 1; i < row; i += 2) for (let j = 1; j < row; j += 2) for (const q of [i * row + j - 1, (i - 1) * row + j]) { const h = cross(P[i * row + j], P[q], grid[m].o); if (h) { c++; at = h; } }
        if (c) say(v.id, 'two staysails through one another', `${n} and ${m} at ${at.toArray().map(x => x.toFixed(1))}, ${c} edges`); }
      if (H.staysails && grid['Mizen staysail'] && grid['Mizen staysail'].K) { const t = grid['Mizen staysail'].K.tack; let d = -9; for (const [m, p] of any) { if (p.key !== 'forecast' || p.name !== 'Quarterdeck') continue; const h = cross(new THREE.Vector3(t.x, t.y, 0.9), new THREE.Vector3(t.x, t.y - 6, 0.9), m); if (h) d = Math.max(d, h.y); }
        if (d > -9 && (t.y - d < 6 * 0.3048 - 0.1 || t.y - d > 7 * 0.3048 + 0.1)) say(v.id, "the mizen staysail's foot off Steel's height", `${(t.y - d).toFixed(2)} m over the quarterdeck at the tack; he has 6 or 7 ft`); }
    }
