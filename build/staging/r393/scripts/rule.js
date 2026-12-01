    /* ── A-CLOTH (round 393): HOW A SAIL'S CLOTH LIES ─────────────────────────────────────────────────────
       Read off every built sail. Its creases: the two middle lines of the cloth's own grid may bend from one side to the
       other five times at most (a belly and the edge of a corner's fan make four; the plane wave every sail wore until r393
       made eight to eleven on the fore-and-aft ones). A cloth that bears on a top has the top's shape in it and is not judged.
       Its seams: the coordinate the cloths are counted on must run from the tack to the leech on a three-cornered sail, so the
       seams are parallel to the leech (Steel 1794), and the two coordinates must span an area (a four-cornered sail's were
       equal). A square sail's head lies along its yard, and its leech stands forward of the line from the yardarm to the clew.
       A crab claw's seams are not judged. A wooden yard has Steel's quarters (Mastmaking p. 46). */
    {
      const cub = ys => { const n = ys.length, M = [], V = [0, 0, 0, 0]; for (let r = 0; r < 4; r++) M.push([0, 0, 0, 0]);
        ys.forEach((y, i) => { const t = 2 * i / (n - 1) - 1, p = [1, t, t * t, t * t * t]; for (let r = 0; r < 4; r++) { V[r] += p[r] * y; for (let c = 0; c < 4; c++) M[r][c] += p[r] * p[c]; } });
        for (let c = 0; c < 4; c++) for (let r = c + 1; r < 4; r++) { const f = M[r][c] / M[c][c]; for (let k = c; k < 4; k++) M[r][k] -= f * M[c][k]; V[r] -= f * V[c]; }
        const X = [0, 0, 0, 0]; for (let r = 3; r >= 0; r--) { let s = V[r]; for (let c = r + 1; c < 4; c++) s -= M[r][c] * X[c]; X[r] = s / M[r][r]; }
        return Math.max(...ys.map((y, i) => { const t = 2 * i / (n - 1) - 1; return Math.abs(y - X[0] - X[1] * t - X[2] * t * t - X[3] * t * t * t); })); };
      /* the sign changes of the second difference along a line: a belly has at most four, a stripe has one for each edge */
      const bends = ys => { let n = 0, was = 0, mx = 0; const d2 = []; for (let i = 1; i < ys.length - 1; i++) d2.push(ys[i - 1] - 2 * ys[i] + ys[i + 1]); d2.forEach(d => { mx = Math.max(mx, Math.abs(d)); });
        d2.forEach(d => { if (Math.abs(d) < mx * 0.12) return; const s = Math.sign(d); if (was && s !== was) n++; was = s; }); return n; };
      let seen = 0;
      g.traverse(o => { if (!o.isMesh || !o.userData.part || o.userData.part.key !== 'sail' || !o.userData.kind) return;
        const P = o.geometry.attributes.position, U = o.geometry.attributes.uv, kd = o.userData.kind; if (!P || !U) return;
        const NW = kd === 'square' ? 28 : 30, NH = kd === 'square' ? 20 : 30; if (P.count !== (NW + 1) * (NH + 1)) return; seen++;
        const at = (i, j) => i * (NH + 1) + j, X = k => P.getX(k), Y = k => P.getY(k), Z = k => P.getZ(k), hyp = (a, b) => Math.hypot(X(a) - X(b), Y(a) - Y(b));
        o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox, br = kd === 'square' ? bb.max.x - bb.min.x : Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y), h = bb.max.y - bb.min.y;
        const nm = `${kd} sail at x ${((bb.min.x + bb.max.x) / 2 + o.getWorldPosition(new THREE.Vector3()).x).toFixed(1)}, head ${(bb.max.y + o.getWorldPosition(new THREE.Vector3()).y).toFixed(1)}, ${br.toFixed(1)} m`;
        let w = 0, b = 0; for (const f of [0.5]) { const ci = []; for (let i = 0; i <= NW; i++) ci.push(Z(at(i, Math.round(NH * f)))); const cj = []; for (let j = 0; j <= NH; j++) cj.push(Z(at(Math.round(NW * f), j))); w = Math.max(w, cub(ci), cub(cj)); b = Math.max(b, bends(ci), bends(cj)); }
        if (typeof CLOTH_REPORT !== 'undefined') CLOTH_REPORT.push([v.id, kd, (w / br * 100).toFixed(2), b]);
        if (o.userData.drape && o.userData.drape.length) { /* a sail bearing on a top has the top's own shape in it */ }
        else if (b > 5) say(v.id, 'a sail striped with creases', `${nm}: ${b} bends on a middle line of the cloth, ${(w / br * 100).toFixed(2)} per cent of it off a cubic`);
        let area = 0; const I = o.geometry.index.array; for (let k = 0; k < I.length; k += 3) { const [a, q, c] = [I[k], I[k + 1], I[k + 2]]; area += Math.abs((U.getX(q) - U.getX(a)) * (U.getY(c) - U.getY(a)) - (U.getX(c) - U.getX(a)) * (U.getY(q) - U.getY(a))) / 2; }
        if (area < 0.5) say(v.id, 'a sail whose cloth has one coordinate', `${nm}: its texture coordinates cover ${area.toFixed(3)} of the square`);
        if (kd === 'tri' && !(o.userData.held || []).includes('foot')) { const z0 = []; for (let k = 0; k < P.count; k++) if (U.getX(k) < 1e-4) z0.push(k); let m = 0; for (const k of z0) m = Math.max(m, hyp(k, z0[0]));
          if (m > 0.05) say(v.id, 'a sail seamed across its leech', `${nm}: the cloths are counted from an edge ${m.toFixed(1)} m long, and they start at the tack`); }
        if (kd === 'square') { let m = 0; for (let i = 0; i <= NW; i++) m = Math.max(m, Math.abs(Z(at(i, 0)))); if (m > 0.03) say(v.id, 'a square sail whose head is off its yard', `${nm}: ${m.toFixed(2)} m before it`);
          for (const i of [0, NW]) { const f = -(Z(at(i, NH / 2)) - (Z(at(i, 0)) + Z(at(i, NH))) / 2); if (f < 0.012 * br) say(v.id, 'a square sail with its leech in the plane of its yard', `${nm}: ${f.toFixed(2)} m forward at mid leech`); } } });
      if (!H.iron) g.traverse(o => { if (!o.isMesh || !o.userData.slung || !o.geometry.parameters || !o.geometry.parameters.height) return;
        const P = o.geometry.attributes.position, L = o.geometry.parameters.height, r = {}; for (let k = 0; k < P.count; k++) { const q = Math.round(Math.abs(P.getY(k)) / (L / 2) * 4); r[q] = Math.max(r[q] || 0, Math.hypot(P.getX(k), P.getZ(k))); }
        for (const [q, k] of [[1, 30 / 31], [2, 7 / 8], [3, 7 / 10], [4, 3 / 7]]) if (!(r[0] > 0) || Math.abs(r[q] / r[0] - k) > 0.01) { say(v.id, "a yard off Steel's quarters", `yard ${L.toFixed(1)} m at x ${o.userData.slung.mastX}: ${(r[q] / r[0]).toFixed(3)} of its slings at quarter ${q}, p. 46 gives ${k.toFixed(3)}`); break; } });
    }
