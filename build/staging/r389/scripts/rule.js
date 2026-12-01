    /* ── A-STEM-SWEPT, A-HEAD, A-BEAKHEAD (round 389, the 74). Steel's figures for a 74, in the rule's own copy (Folios II,
       XX, XLVIII, XLIX, L), read off the built meshes. Heights are feet over the upper edge of the rabbet, 18 ft 4 in of
       which are under water; distances are feet before the foreside of the stem, which stands 1 ft 2 in before the foremost
       perpendicular. STEM: the timber's foreside at every row within 5 cm of the sweep, its head's height, the planking's
       end 1 ft 5 in abaft it, the perpendicular where the masts register it, and the bowsprit's stive and its seat on the
       stem's head. HEAD: the knee's reach, height and siding at the fore part; the figure's reach and height; the main
       rail's height at the stem and at the hair-bracket's scroll, its scantlings; the number and stations of the head
       timbers; the middle and lower rails between the cheek and the main rail, outside the side; the boomkins' angle and
       reach; the ledges' breadth, and no ledge through the side. BEAKHEAD: nothing of the side over the platform before
       the bulkhead, the bulkhead's station, breadth, height and stanchions, and the platform's edge on the side. SILENCE:
       a two-decker of grade 2 with a table of bodies and no headTable or no swept stem or no beakhead is convicted. */
    if (H.bodies && (H.head || 0) >= 2) {
      const sw = H.stem && H.stem.form === 'swept', fc = ((H.islands && H.islands.list) || []).find(i => i.beakhead);
      if (!sw) say(v.id, 'a hull from a table of bodies on a class stem', 'hull.bodies recorded, hull.stem not swept');
      if (!H.headTable) say(v.id, 'a hull from a table of bodies with a class head', 'hull.bodies recorded, hull.headTable absent');
      if (!fc) say(v.id, 'a hull from a table of bodies with no beakhead', 'hull.bodies recorded, no island has a beakhead');
      if (sw && H.headTable) {
        const FT = 0.3048, Y = h => (h - (18 + 4 / 12)) * FT, X0 = H.stem.fpX - 14 * 0.0254, X = d => X0 - d * FT;
        g.updateMatrixWorld(true);
        const iv = new THREE.Matrix4().copy(g.matrixWorld).invert(), ptsOf = o => { const a = o.geometry.attributes.position, out = []; for (let i = 0; i < a.count; i++) out.push(new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).applyMatrix4(iv)); return out; };
        const part = {}, skin = []; let stemO = null, sprits = [], cutters = [];
        g.traverse(o => { if (!o.isMesh || !o.geometry.attributes.position) return;
          const d = o.userData.headPart || o.userData.beak; if (d) (part[(o.userData.beak ? 'beak:' : '') + d.kind] = part[(o.userData.beak ? 'beak:' : '') + d.kind] || []).push({ d, V: ptsOf(o) });
          let p = o, K = null; while (p && !K) { K = p.userData && p.userData.part; p = p.parent; } if (!K) return;
          if (K.key === 'stempost' && K.name === 'Stem') stemO = ptsOf(o);
          if (K.key === 'bowsprit') sprits.push(o);
          if (K.key === 'planking') for (const q of ptsOf(o)) skin.push(q);
          if (['planking', 'rail', 'wale', 'forecast'].includes(K.key)) cutters.push([K.key, ptsOf(o)]); });
        const mm = (A, k) => { let a = Infinity, b = -Infinity; for (const q of A) { if (q[k] < a) a = q[k]; if (q[k] > b) b = q[k]; } return [a, b]; }, bad = (n, w) => say(v.id, n, w), far = (a, b, t) => !(Math.abs(a - b) <= t);
        /* the stem */
        if (!stemO) bad('a swept stem not built', 'no Stem mesh');
        else {
          let w = 0, at = 0; for (let i = 0; i + 3 < stemO.length; i += 4) { const y = stemO[i].y, e = Math.abs(stemO[i].x - sweptForeX(H, y)); if (e > w) { w = e; at = y; } }
          if (w > 0.05) bad('a stem off its sweep', `the foreside at y ${at.toFixed(2)} stands ${w.toFixed(3)} m off Steel's arc`);
          const hd = mm(stemO, 'y')[1]; if (far(hd, Y(35.75), 0.05)) bad("a stem's head off its height", `${hd.toFixed(3)} m over the water, Steel's 35 ft 9 in is ${Y(35.75).toFixed(3)}`);
          let sg = 0; for (let i = 0; i < skin.length; i++) { const q = skin[i]; if (q.y < -2 || q.y > 5 || Math.abs(q.z) > 0.165 || q.x > -20) continue; sg = Math.max(sg, Math.abs(q.x - (sweptForeX(H, q.y) + 17 * 0.0254))); }
          if (sg > 0.12) bad("planking off the stem's after side", `a hood-end ${sg.toFixed(3)} m off it`);
          const P = SHIPS_HULL.steelPerpendiculars(H); if (far(P.fp, H.stem.fpX, 0.05)) bad('a swept stem off the foremost perpendicular', `the masts register it at x ${P.fp.toFixed(3)}, the stem is swept from ${H.stem.fpX}`);
        }
        { const main = sprits.map(o => ({ o, V: ptsOf(o) })).sort((a, b) => mm(a.V, 'x')[0] - mm(b.V, 'x')[0])[0];
          if (!main) bad('a head with no bowsprit', ''); else {
            const lo = main.V.filter(q => q.x < mm(main.V, 'x')[0] + 0.5), hi = main.V.filter(q => q.x > mm(main.V, 'x')[1] - 0.6), c = A => A.reduce((s, q) => s.add(q), new THREE.Vector3()).multiplyScalar(1 / A.length), a = c(lo), b = c(hi), st = Math.atan2(a.y - b.y, b.x - a.x) * 180 / Math.PI;
            if (far(st, Math.asin(16 / 36) * 180 / Math.PI, 0.4)) bad('a bowsprit off its stive', `${st.toFixed(2)} degrees, Steel's 1 ft 4 in in a yard is 26.39`);
            const yS = b.y + (b.x - X0) * Math.tan(st * Math.PI / 180), r = Math.max(...hi.map(q => Math.abs(q.z))), gap = yS - r / Math.cos(st * Math.PI / 180) - Y(35.75);
            if (far(gap, 0, 0.06)) bad("a bowsprit off the stem's head", `its under side stands ${gap.toFixed(3)} m over it`);
            if (sprits.length < 2) bad('a bowsprit that ends at the stem', 'no heel inboard'); } }
        /* the head */
        const need = { knee: 1, mainRail: 2, middleRail: 2, lowerRail: 2, headTimber: 6, hairBracket: 2, boomkin: 2, figure: 1, figureHead: 1, flat: 1, gammoning: 2, seat: 4 };
        for (const k of Object.keys(need)) if ((part[k] || []).length !== need[k]) bad('a head part missing', `${k}: ${(part[k] || []).length} drawn, ${need[k]} wanted`);
        if (Object.keys(need).every(k => (part[k] || []).length)) {
          const kn = part.knee[0].V, kx = mm(kn, 'x')[0], tip = kn.filter(q => q.x < kx + 0.15);
          if (far(kx, X(15), 0.04)) bad('a knee of the head off its reach', `${((X0 - kx) / FT).toFixed(2)} ft before the stem, Steel 15 ft 0 in`);
          if (far(mm(tip, 'y')[1], Y(35), 0.06)) bad('a knee of the head off its height', `${mm(tip, 'y')[1].toFixed(3)} m at the fore part, Steel ${Y(35).toFixed(3)}`);
          if (far(mm(tip, 'z')[1] * 2, 5 * 0.0254, 0.03) || far(mm(kn, 'z')[1] * 2, 16.5 * 0.0254, 0.03)) bad('a knee of the head off its siding', `${(mm(tip, 'z')[1] * 2).toFixed(3)} m at the fore part and ${(mm(kn, 'z')[1] * 2).toFixed(3)} at the stem`);
          const fg = [...part.figure, ...part.figureHead, ...(part.figureArm || [])].flatMap(q => q.V);
          if (far(mm(fg, 'x')[0], X(15.75), 0.12)) bad('a figure off its reach', `${((X0 - mm(fg, 'x')[0]) / FT).toFixed(2)} ft before the stem, Steel 15 ft 9 in`);
          if (far(mm(fg, 'y')[1], Y(42), 0.05)) bad('a figure off its height', `${mm(fg, 'y')[1].toFixed(3)} m, Steel's 42 ft 0 in is ${Y(42).toFixed(3)}`);
          for (const R of part.mainRail) {
            const ns = R.V.filter(q => Math.abs(q.x - X0) < 0.12), ts = mm(ns, 'y')[1], fe = R.V.filter(q => q.x < mm(R.V, 'x')[0] + 0.02), hq = mm(ns, 'y'), wq = mm(ns.map(q => ({ z: Math.abs(q.z) })), 'z');
            if (far(ts, Y(34), 0.04)) bad('a main rail off its height at the stem', `${sideOf(R.d.sgn)}: ${ts.toFixed(3)} m, Steel's 34 ft 0 in is ${Y(34).toFixed(3)}`);
            if (far(mm(R.V, 'x')[0], X(12), 0.15) || far(mm(fe, 'y')[1], Y(38.25), 0.12)) bad("a main rail off the hair-bracket's scroll", `${sideOf(R.d.sgn)}: ends ${((X0 - mm(R.V, 'x')[0]) / FT).toFixed(2)} ft before the stem at y ${mm(fe, 'y')[1].toFixed(2)}`);
            if (far(hq[1] - hq[0], 0.228, 0.05)) bad('a main rail off its moulding', `${(hq[1] - hq[0]).toFixed(3)} m deep at the stem, Steel's taper there is 0.228`);
          }
          const ds = part.headTimber.filter(t => t.d.sgn > 0).map(t => (X0 - (mm(t.V, 'x')[0] + mm(t.V, 'x')[1]) / 2) / FT).sort((a, b) => a - b);
          if (far(ds[2], 8, 0.1) || far(ds[1], 4, 0.3) || !(ds[0] >= 0 && ds[0] < 0.8)) bad('head timbers off their stations', `${ds.map(q => q.toFixed(2)).join(', ')} ft before the stem; Steel's foremost is 8 ft 0 in, the others at the stem and evenly between`);
          for (const t of part.headTimber) { const x = (mm(t.V, 'x')[0] + mm(t.V, 'x')[1]) / 2, rl = part.mainRail.find(R => R.d.sgn === t.d.sgn).V.filter(q => Math.abs(q.x - x) < 0.12), up = mm(t.V, 'y')[1], lo = mm(rl, 'y')[0];
            if (far(up, lo, 0.14)) bad('a head timber short of the main rail', `${sideOf(t.d.sgn)}, ${((X0 - x) / FT).toFixed(1)} ft before the stem: its head is ${(lo - up).toFixed(3)} m under the rail`);
            if (Math.min(...t.V.map(q => Math.abs(q.z))) > 0.22) bad("a head timber off the knee's side", `${sideOf(t.d.sgn)}, ${((X0 - x) / FT).toFixed(1)} ft before the stem`); }
          for (const b of part.boomkin) { const V = b.V, xa = mm(V, 'x'), c = A => A.reduce((s, q) => s + Math.abs(q.z), 0) / A.length, zo = c(V.filter(q => q.x < xa[0] + 0.01)), zi = c(V.filter(q => q.x > xa[1] - 0.01)), an = Math.atan2(zo - zi, xa[1] - xa[0]) * 180 / Math.PI;
            if (far(an, 36, 1)) bad('a boomkin off its angle', `${sideOf(b.d.sgn)}: ${an.toFixed(1)} degrees to the middle line, Steel 36`); }
          { const V = part.flat[0].V; let w = 0, wx = 0; const HSh = SHIPS_HULL.hullSurface(H);
            for (const q of V) { const rl = part.mainRail[0].V.filter(p => Math.abs(p.x - q.x) < 0.1); if (!rl.length) continue; const zo = Math.max(...rl.map(p => Math.abs(p.z))); if (Math.abs(q.z) - zo > w) { w = Math.abs(q.z) - zo; wx = q.x; } }
            if (w > 0.02) bad('a ledge through the main rail', `a ledge at x ${wx.toFixed(2)} stands ${w.toFixed(3)} m outside it`); }
        }
        /* the beakhead */
        if (fc) {
          const xB = X(-7.5), fl = part['beak:flat'], bk = part['beak:bulkhead'], st = part['beak:stanchions'];
          if (!fl || !bk || !st) bad('a beakhead not built', `platform ${!!fl}, bulkhead ${!!bk}, stanchions ${!!st}`);
          else {
            const yF = mm(fl[0].V, 'y')[1];
            if (!(yF < Y(34) && yF > Y(34) - 0.25)) bad("a beakhead's platform off the main rail's level", `${yF.toFixed(3)} m, the rail's upper side at the stem is ${Y(34).toFixed(3)}`);
            for (const [k, V] of cutters) { const n = V.filter(q => q.x < xB - 0.06 && q.x > X0 - 0.3 && q.y > yF + 0.03); if (n.length) bad("the ship's side standing before the beakhead's bulkhead", `${k}: ${n.length} vertices over the platform, to x ${mm(n, 'x')[0].toFixed(2)}`); }
            const bx = mm(bk[0].V, 'x'); if (far(bx[0], xB, 0.06)) bad("a beakhead's bulkhead off its station", `x ${bx[0].toFixed(3)}, Steel's 7 ft 6 in abaft the stem is ${xB.toFixed(3)}`);
            const by = mm(bk[0].V, 'y'); if (far(by[0], yF, 0.03)) bad("a beakhead's bulkhead off the platform", `its foot is at ${by[0].toFixed(3)}, the platform at ${yF.toFixed(3)}`);
            const HSb = SHIPS_HULL.hullSurface(H), ue = fc.u[0] + 1e-6, dk = HSb.islandDeck(ue); if (far(by[1] - dk, 33 * 0.0254, 0.03)) bad("a beakhead's planksheer off its height", `${(by[1] - dk).toFixed(3)} m over the forecastle's deck, Folio LV 2 ft 9 in`);
            const near = skin.filter(q => Math.abs(q.x - xB) < 0.25 && q.y > yF + 0.1 && q.y < yF + 1.0).map(q => Math.abs(q.z)), hb = Math.max(...bk[0].V.filter(q => q.y < yF + 1.0).map(q => Math.abs(q.z)));
            if (!near.length || far(hb, Math.max(...near), 0.15)) bad("a beakhead's bulkhead off the side", `half-breadth ${hb.toFixed(3)}, the planking's ${near.length ? Math.max(...near).toFixed(3) : 'absent'}`);
            const zs = [...new Set(st[0].V.filter(q => q.z > 0).map(q => Math.round(q.z * 1000) / 1000))].sort((a, b) => b - a), clear = []; for (let i = 1; i + 1 < zs.length; i += 2) clear.push(zs[i] - zs[i + 1]);
            if (far(clear[0], 0.9144, 0.02) || far(clear[1], 0.762, 0.02) || clear.slice(2).some(c => far(c, 0.762, 0.05))) bad("a beakhead's stanchions off their spacing", `${clear.map(c => c.toFixed(3)).join(', ')} m in the clear from the side; Steel 0.914, 0.762, then about 0.762`);
            let w = 0, wx = 0; const vAt = (u, y) => { let a = 0, b = 1; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (SHIPS_HULL.surfacePoint(H, HSb, u, m)[1] < y) a = m; else b = m; } return (a + b) / 2; };
            for (const q of fl[0].V.filter(p => p.z > 0.2)) { let e = 9; for (let k = 0; k <= 300; k++) { const u = 0.04 * Math.pow(k / 300, 2), s = SHIPS_HULL.surfacePoint(H, HSb, u, vAt(u, yF)); e = Math.min(e, Math.hypot(s[0] - q.x, Math.abs(s[2]) - q.z)); } if (e > w) { w = e; wx = q.x; } }
            if (w > 0.12) bad("a beakhead's platform off the side", `its edge at x ${wx.toFixed(2)} stands ${w.toFixed(3)} m off the planking`);
          }
        }
      }
    }

