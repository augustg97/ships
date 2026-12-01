import sys
src,dst=sys.argv[1:3]
s=open(src,encoding='utf8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90])
    s=s.replace(a,b)
OV='SHIPS_HULL.sideOver(H, %s, %s, %s)'
rep("const err = maxZ - (Math.abs(spr(u)[2]) + rr * 0.3);","const tI = HSr.islandTop(u);   /* r388: over an island the cap stands on the wall's top, which leans */\n          const err = maxZ - ((H.bodies && tI !== null ? SHIPS_HULL.sideOver(H, HSr, u, tI) : Math.abs(spr(u)[2])) + rr * 0.3);")
rep("const p = SHIPS_HULL.surfacePoint(H, HSs, 1, (a + b) / 2); return (memo[k] = [p[0], Math.abs(p[2])]); };","const p = SHIPS_HULL.surfacePoint(H, HSs, 1, (a + b) / 2); return (memo[k] = [p[0], a === b && H.bodies ? SHIPS_HULL.sideOver(H, HSs, 1, y) : Math.abs(p[2])]); };")
rep("const inset = Math.abs(SHIPS_HULL.surfacePoint(H, H2, u, 1)[2]) - Math.abs(P4.z);","const inset = (H.bodies ? SHIPS_HULL.sideOver(H, H2, u, P4.y) : Math.abs(SHIPS_HULL.surfacePoint(H, H2, u, 1)[2])) - Math.abs(P4.z);")
rep("return t !== null && y <= t ? Math.abs(SHIPS_HULL.surfacePoint(H, HSa, u1, 1)[2]) : null; }","return t !== null && y <= t ? (H.bodies ? SHIPS_HULL.sideOver(H, HSa, u1, y) : Math.abs(SHIPS_HULL.surfacePoint(H, HSa, u1, 1)[2])) : null; }")
rep("return { y: t !== null && t > p[1] ? t : p[1], half: Math.abs(p[2]) }; };","return { y: t !== null && t > p[1] ? t : p[1], half: H.bodies && t !== null && t > p[1] ? SHIPS_HULL.sideOver(H, HSg, u, t) : Math.abs(p[2]) }; };")
rep("          const u = uOfX(pos.getX(k));\n          const tI","""          const u = uOfX(pos.getX(k));
          if (H.bodies) {   /* r388: on a bluff bow x does not name the station; the outer face's distance in plan from the edge it caps */
            let d = Infinity; const ox = pos.getX(k + 3);
            for (let q = 0; q <= 1200; q++) { const uq = q < 400 ? 0.05 * Math.pow(q / 400, 3) : 0.05 + 0.95 * (q - 400) / 800, tq = HSr.islandTop(uq);
              d = Math.min(d, Math.hypot(spr(uq)[0] - ox, (tq !== null ? SHIPS_HULL.sideOver(H, HSr, uq, tq) : Math.abs(spr(uq)[2])) - maxZ)); }
            walked++; if (d - rr * 0.3 > tol) { off++; if (d > Math.abs(worst)) { worst = d; wu = u; } }
            continue;
          }
          const tI""")
# the cheek: the plan distance from the skin. On a bluff bow the side runs athwartships, and a half-breadth compared at one x reads the
# skin's slope as a gap
rep("            const off = Math.abs(Math.abs(sp[2]) - r.zLo);\n","""            /* r388: the distance in plan. On a bow as bluff as Steel's the side runs athwartships, and a half-breadth compared at one x reads
               the skin's slope as a gap (0.07 m where the face stands 0.02 m off) */
            let off = Math.abs(Math.abs(sp[2]) - r.zLo);
            for (let k = 0; k <= 400; k++) { const uk = 0.12 * Math.pow((k + 1) / 401, 3), q = SHIPS_HULL.surfacePoint(H, HSc, uk, vAtYc(uk, y)); off = Math.min(off, Math.hypot(q[0] - r.x, Math.abs(q[2]) - r.zLo)); }
""")
NEW=r'''
    /* ── A-BODIES (round 388): THE SIDE STANDS WHERE THE TABLE OF BODIES PUTS IT. Read off the BUILT planking mesh (its own u) at each
       of Steel's eighteen timbers, against this rule's own copy of his figures: (a) the half-breadths at the lower and the upper height
       of breadth and at the top-timber line, within 0.05 m; (b) two diagonals under the water, within 0.12 m, the heights spread over
       the hull's draught; (c) every vertex of a raised deck's side over the topside, against the line through the top-timber and
       topside half-breadths, within 0.10 m; (d) the stern's end closes on the post at the waterline (under 0.5 m); (e) a timber hull
       with a sheer table and no bodies is convicted. */
    if (H.sheerTable && !H.bodies) say(v.id, 'a tabled hull without its bodies', 'hull.sheerTable is recorded and hull.bodies is not');
    if (H.bodies) {
      const A = [[5.5, 27.0833, 27.5, 12.5, 38, 16.2708, 40.1667, 16.2708], [11, 25.4583, 26.1875, 17.4375, 37.5417, 17.6875, 39.7083, 17.6875], [16.5, 24.2708, 25.25, 20.2708, 37.1667, 18.7083, 39.3333, 18.625],
        [27.5, 22.6458, 24, 23, 36.5417, 19.9167, 38.7083, 19.6667], [38.5, 21.7292, 23.4583, 23.8958, 36.0625, 20.4583, 38.2292, 20.125], [49.5, 21.3333, 23.3542, 24, 35.6667, 20.6667, 37.8333, 20.25],
        [66, 21.25, 23.3333, 24, 35.3333, 20.6667], [82, 21.25, 23.3333, 24, 35.3333, 20.6667], [94.3333, 21.25, 23.3542, 23.9583, 35.5417, 20.6667, 38.5417, 19.875], [105.3333, 21.2917, 23.4167, 23.9167, 35.8125, 20.5417, 39.3125, 19.75],
        [116.3333, 21.4167, 23.5, 23.7292, 36.1875, 20.3542, 39.6875, 19.5833], [127.3333, 21.7292, 23.7083, 23.25, 36.7292, 19.9375, 40.2292, 19.25], [138.3333, 22.3333, 24.0417, 22.5, 37.3958, 19.1667, 42.0625, 18.5],
        [149.3333, 23.25, 24.625, 21.4167, 38.1875, 18.0417, 42.8542, 17.25], [160.3333, 24.6042, 25.5, 19.9167, 39.125, 16.625, 43.7917, 15.75], [165.8333, 25.4583, 26.0833, 18.8958, 39.6667, 15.7917, 44.3333, 14.9167],
        [171.3333, 26.4583, 26.7708, 17.625, 40.2292, 14.8958, 44.8958, 14.1667]];
      /* two diagonals: the third (13 ft 8 3/4 in up, 13 ft 0 1/2 in out) and the first (7 ft 8 in, 3 ft 10 in): [station ft, third, first] */
      const D = [[16.5, 9.7917, 4.9167], [27.5, 13, 6.875], [38.5, 15.2292, 7.6458], [66, 17.5, 8.1458], [105.3333, 16.6875, 8.0208], [127.3333, 14.6875, 7.2708], [149.3333, 10.2917, 5.2083], [160.3333, 7.0417, 3.5625]];
      const FT = 0.3048, LP = 175.5, WLF = 18 + 4 / 12, HSb = SHIPS_HULL.hullSurface(H), Yb = h => h >= WLF ? (h - WLF) * FT : H.draught * (h / WLF - 1);
      g.updateMatrixWorld(true);
      const ib = new THREE.Matrix4().copy(g.matrixWorld).invert(), vb = new THREE.Vector3(), cols = new Map();
      g.traverse(o => { const p = tagOf(o); if (!o.isMesh || !p || p.key !== 'planking' || !o.geometry.attributes.uv) return;
        const M = new THREE.Matrix4().multiplyMatrices(ib, o.matrixWorld), a = o.geometry.attributes.position, uv = o.geometry.attributes.uv;
        for (let i = 0; i < a.count; i++) { const k = uv.getX(i).toFixed(6); vb.fromBufferAttribute(a, i).applyMatrix4(M); if (vb.z < -0.001) continue; if (!cols.has(k)) cols.set(k, []); cols.get(k).push([vb.y, Math.abs(vb.z)]); } });
      const ks = [...cols.entries()].filter(([, c]) => c.length > 20).map(([k, c]) => ({ u: +k, c: c.sort((a, b) => a[0] - b[0]) })).sort((a, b) => a.u - b.u);
      const inCol = (c, y) => { let i = 0; while (i < c.length - 2 && c[i + 1][0] < y) i++; const t = (y - c[i][0]) / Math.max(1e-6, c[i + 1][0] - c[i][0]); return c[i][1] + (c[i + 1][1] - c[i][1]) * t; };
      const meshHalf = (u, y) => { let i = 0; while (i < ks.length - 2 && ks[i + 1].u < u) i++; const t = (u - ks[i].u) / Math.max(1e-9, ks[i + 1].u - ks[i].u); return inCol(ks[i].c, y) * (1 - t) + inCol(ks[i + 1].c, y) * t; };
      if (ks.length < 50) say(v.id, 'the planking has no stations to read', `${ks.length}`);
      else {
        const chk = (what, st, h, want, tol) => { const y = Yb(h), u = st / LP; if (y > HSb.sheer(u)) return; const got = meshHalf(u, y); if (Math.abs(got - want * FT) > tol)
          say(v.id, 'a half-breadth off the table of bodies', `${what}, ${st} ft abaft the foremost perpendicular: ${got.toFixed(3)} m, the table ${(want * FT).toFixed(3)}`); };
        for (const r of A) { chk('the lower height of breadth', r[0], r[1], r[3], 0.05); chk('the upper height of breadth', r[0], r[2], r[3], 0.05); chk('the top-timber line', r[0], r[4], r[5], 0.05); }
        for (const r of D) for (const [w, hu, b, l] of [['the third diagonal', 13 + 8.75 / 12, 13 + 0.5 / 12, r[1]], ['the first diagonal', 7 + 8 / 12, 3 + 10 / 12, r[2]]]) { const n = Math.hypot(hu, b); if (hu - hu * l / n > 1) chk(w, r[0], hu - hu * l / n, b * l / n, 0.12); }
        const post = meshHalf(1, 0.02); if (post > 0.5) say(v.id, 'the stern open under the wing transom', `${post.toFixed(2)} m off the middle line at the waterline`);
      }
      const T = A.filter(r => r.length > 6).concat([]);
      const uAtX = x => { let a = 0, b = 1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if ((m - 0.5) * H.lwl + HSb.rake(m) < x) a = m; else b = m; } return (a + b) / 2; };
      let worst = 0, wx = 0;
      g.traverse(o => { const p = tagOf(o); if (!o.isMesh || !p || p.key !== 'forecast' || !(o.material && o.material.uniforms && o.material.uniforms.uQPN)) return;
        const M = new THREE.Matrix4().multiplyMatrices(ib, o.matrixWorld), a = o.geometry.attributes.position;
        for (let i = 0; i < a.count; i++) { vb.fromBufferAttribute(a, i).applyMatrix4(M); const u = uAtX(vb.x), f = u * LP; if (vb.y < HSb.sheer(u) + 0.8 || f < T[0][0] || f > T[T.length - 1][0]) continue;
          let k = 0; while (k < T.length - 2 && T[k + 1][0] < f) k++; const t = (f - T[k][0]) / (T[k + 1][0] - T[k][0]);
          const at = r => { const h = vb.y / FT + WLF; return r[5] + (r[7] - r[5]) * (h - r[4]) / (r[6] - r[4]); };
          if (T[k + 1][0] - T[k][0] > 12) continue;                  // across the waist there is no side over the sheer
          const want = (at(T[k]) * (1 - t) + at(T[k + 1]) * t) * FT, d = Math.abs(Math.abs(vb.z) - want); if (d > worst) { worst = d; wx = vb.x; } } });
      if (worst > 0.10) say(v.id, "a raised deck's side off the table's topside", `${worst.toFixed(2)} m at x ${wx.toFixed(1)}`);
    }
    /* ── A-SHROUD-CLEAR (round 388): NO LOWER SHROUD PASSES THROUGH THE SIDE IT STANDS OUTSIDE. Steel asks a channel's breadth to be
       "sufficient to clear the shrouds of the roughtree rail". Each lower shroud on a recorded channel, as built, against every triangle
       of the rail, the raised decks' sides, the roundhouse, the bulwark's furniture and the raised decks' guns. */
    if (H.channels) {
      const SH = [], TR = [], keys = new Set(['rail', 'forecast', 'roundhouse', 'bulwarkStanchion', 'pinRail', 'islandGun']);
      g.updateMatrixWorld(true);
      const is = new THREE.Matrix4().copy(g.matrixWorld).invert();
      g.traverse(o => { const p = tagOf(o); if (!o.isMesh || !p) return;
        if (p.key === 'shroud' && o.userData.segs && o.userData.mast != null) o.userData.segs.forEach((q, i) => SH.push({ n: `mast ${o.userData.mast}, shroud ${i}`, a: new THREE.Vector3(...q[0]), b: new THREE.Vector3(...q[1]) }));
        else if (keys.has(p.key)) { const M = new THREE.Matrix4().multiplyMatrices(is, o.matrixWorld), a = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : a.count;
          for (let i = 0; i + 2 < n; i += 3) TR.push({ k: p.name || p.key, t: [0, 1, 2].map(j => new THREE.Vector3().fromBufferAttribute(a, I ? I.getX(i + j) : i + j).applyMatrix4(M)) }); } });
      const bad = {}, ray = new THREE.Ray(), hit = new THREE.Vector3();
      for (const s of SH) { const d = s.b.clone().sub(s.a), len = d.length(); d.normalize(); ray.set(s.a, d);
        const bx = new THREE.Box3().setFromPoints([s.a, s.b]);
        for (const q of TR) { if (Math.max(q.t[0].y, q.t[1].y, q.t[2].y) < bx.min.y || Math.min(q.t[0].x, q.t[1].x, q.t[2].x) > bx.max.x || Math.max(q.t[0].x, q.t[1].x, q.t[2].x) < bx.min.x) continue;
          if (ray.intersectTriangle(q.t[0], q.t[1], q.t[2], false, hit) && hit.distanceTo(s.a) < len) (bad[q.k] = bad[q.k] || new Set()).add(s.n); } }
      for (const [k, w] of Object.entries(bad)) say(v.id, 'a shroud through the side', `${k}: ${w.size} of ${SH.length} lower shrouds, the first ${[...w][0]}`);
      if (!SH.length) say(v.id, 'no lower shrouds to read on recorded channels', '');
    }
'''
m="    /* ── A-STERN-ON-FACE (round 355):"
rep(m,NEW.lstrip('\n')+m)
open(dst,'w',encoding='utf8').write(s)
