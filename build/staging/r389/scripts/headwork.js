/* ── THE STEM SWEPT BY A TABLE, AND THE BOWSPRIT ON IT (hull.stem.form 'swept', round 389, the 74) ────────────────
   Steel (Folio II) gives the centre the aft side of the stem is swept from, 23 ft 9 in over the upper edge of the rabbet of
   the keel and 24 ft 0 in abaft the foremost perpendicular, and the stem's moulding, 1 ft 5 in. Its foreside is therefore an
   arc of 25 ft 2 in, foremost 1 ft 2 in before the perpendicular, and it stands upright from there to its head. Until this
   round the 74's stem was the class's raked line and stood 4.0 m before the waterline's end at the sheer. Heights under the
   water are spread over the hull's own draught, as the table of bodies' are (round 388). stemForeX(y) is the foreside; the
   planking ends at its after side, stemLineOf's line. */
function stemSweep(S) {
  const T = S.stem && S.stem.form === 'swept' ? S.stem : null;
  if (!T) return null;
  const FT = 0.3048, f = v => v[0] + v[1] / 12, wl = f(T.waterlineOverRabbetFt), up = f(T.centreUpFt), R = up + f(T.mouldedFt);
  const hOf = y => y >= 0 ? wl + y / FT : wl * (1 + y / S.draught), yOf = h => h >= wl ? (h - wl) * FT : (h / wl - 1) * S.draught;
  const foreX = y => { const d = Math.max(0, up - hOf(y)); return T.fpX + FT * (f(T.centreAbaftFt) - Math.sqrt(Math.max(0, R * R - d * d))); };
  return { foreX, hOf, yOf, X0: foreX(yOf(up)), mouldM: f(T.mouldedFt) * FT, yHead: yOf(f(T.headFt)), fpX: T.fpX };
}
/* The bowsprit's axis where it leaves the ship, and its steeve. Where the stem is swept the spar lies on the stem's head at
   the table's stive, so much in a yard of its length, and its heel runs on down inside the ship to the deck. */
function bowspritOf(S, H) {
  const W = stemSweep(S), B = S.beam;
  if (W && S.bowspritStiveIn) {
    const steeve = Math.asin(S.bowspritStiveIn / 36), r = B * 0.020, y0 = W.yHead + r / Math.cos(steeve), dk = H.deck(0.04) + r;
    return { x0: W.X0, y0, steeve, heelM: Math.max(0, (y0 - dk) / Math.sin(steeve)) };
  }
  const isl = H.islandOf(0.02), y0 = isl && isl.spritHeel !== 'main' ? H.islandDeck(0.02) : H.deck(0.02);
  return { x0: -S.lwl / 2 + H.rake(0.02), y0, steeve: (S.steeve || 22) * Math.PI / 180, heelM: 0 };
}

/* ── THE HEAD, FROM A TABLE (hull.headTable, round 389, the 74) ───────────────────────────────────────────────────
   Steel, Folios XLVIII–L, gives the 74's head: how far the knee and the figure stand before the stem, the heights of the
   main rail at the stem, of the knee at its fore part, of the hair-bracket's scroll and of the figure's head, and the
   scantlings of the knee, the three rails, the head timbers, the beam, the ledges and the boomkins. Book II says how they
   are drawn. Distances are feet before the foreside of the stem (d), heights are feet over the rabbet (h). */
function headLayout(S, H) {
  const T = S.headTable, W = stemSweep(S);
  if (!T || !W) return null;
  const FT = 0.3048, f = v => v[0] + v[1] / 12, X = d => W.X0 - d * FT, Y = W.yOf, D = x => (W.X0 - x) / FT;
  const kneeTh = f(T.kneeSidedFt[0]) * FT, dFig = f(T.figureFt), dHair = dFig - f(T.hairAbaftFt), dKnee = f(T.kneeFt), hMain = f(T.mainRailAtStemFt), hScroll = f(T.scrollFt);
  const hKnee = f(T.kneeForeFt), dTimb = f(T.foremostTimberFt), dBeak = -f(T.beakheadFt), CL = cheekLines(S, H);
  const upTop = S.cheeks ? W.hOf(CL.lowerSide('upper', CL.yT) + CL.dep('upper', S.cheeks.armSideM)) : hMain - 4;
  const kneeTop = pchip([{ u: 0, r: upTop + T.cutDownFt }, { u: 5, r: upTop + T.cutDownFt + 0.7 }, { u: dTimb, r: upTop + T.cutDownFt + 1.6 }, { u: dHair, r: hKnee - 0.8 }, { u: dKnee, r: hKnee }]);
  const yRail = f(T.planksheerFt) + f(T.timberHeadFt);                       // the rail's head: the anchor-stopper's timber-head over the planksheer
  const mainTop = pchip([{ u: dBeak - 0.5, r: yRail }, { u: dBeak, r: yRail - 1.2 }, { u: dBeak + 0.7, r: hMain + 2.2 }, { u: dBeak + 1.8, r: hMain + 0.5 }, { u: dBeak + 3.5, r: hMain }, { u: 0, r: hMain },
                         { u: 4, r: hMain + 0.15 }, { u: dTimb, r: hMain + 1.2 }, { u: 10.2, r: hMain + 2.6 }, { u: dHair, r: hScroll }]);
  const lin = (P, k) => P[0] + (P[1] - P[0]) * k, span = d => Math.max(0, Math.min(1, (d - dBeak) / (dHair - dBeak)));
  /* the main rail's outside: a straight line in plan from the side at the beakhead to the figure's side, kept off the bow */
  const sideAtY = (x, y) => { let a = 0.0005, b = 0.5; const px = u => surfacePoint(S, H, u, vAtY(S, H, u, y)); if (px(a)[0] > x) return 0;
    for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (px(m)[0] < x) a = m; else b = m; } return Math.abs(px((a + b) / 2)[2]); };
  const sideZ = (x, y) => Math.max(sideAtY(x, Math.min(y, H.sheer(0.02) - 0.02)), 0);
  const zB = sideZ(X(dBeak), Y(hMain + 3)) + f(T.mainRail.sidedFt[0]) * FT, zF = T.figureHalfM + f(T.mainRail.sidedFt[1]) * FT;
  const mainZ = d => { const line = zB + (zF - zB) * span(d), y = Y(mainTop(d)); return Math.max(line, sideZ(X(d), y) + lin([f(T.mainRail.sidedFt[0]), f(T.mainRail.sidedFt[1])], span(d)) * FT - 0.02); };
  const mould = (R, d) => lin([f(R.mouldedFt[0]), f(R.mouldedFt[1])], span(d)) * FT, sided = (R, d) => lin([f(R.sidedFt[0]), f(R.sidedFt[1])], span(d)) * FT;
  /* a head timber's outside at station d: from the knee's side, hollow, out to the main rail's under side */
  const timber = d => {
    const x = X(d), zi = kneeTh / 2 - 0.02, yi = d >= -0.01 ? Y(kneeTop(Math.max(0, d)) - 0.75) : Y(upTop), yo = Y(mainTop(d)) - mould(T.mainRail, d), zo = mainZ(d) - sided(T.mainRail, d);
    const P = [[zi, yi], [zi + (zo - zi) * 0.72, yi + (yo - yi) * 0.12], [zo, yo]];
    const at = t => [0, 1].map(k => (1 - t) * (1 - t) * P[0][k] + 2 * t * (1 - t) * P[1][k] + t * t * P[2][k]);
    const zAt = y => { let a = 0, b = 1; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (at(m)[1] < y) a = m; else b = m; } return at((a + b) / 2)[0]; };
    return { x, at, zAt, yi, yo };
  };
  /* the middle and lower rails divide the height from the upper cheek to the main rail evenly at every timber */
  const railAt = (which, d) => {
    const R = T[which], yo = Y(mainTop(Math.max(d, dBeak + 2))) - mould(T.mainRail, d), yc = Y(d <= 0 ? upTop : kneeTop(d) - T.cutDownFt * 0.5);
    const yc1 = yc, y = which === 'middleRail' ? yo - (yo - yc1) / 3 : yo - (yo - yc1) * 2 / 3, tm = timber(Math.max(d, dBeak + 1));
    const s = sideZ(X(d), y), zT = tm.zAt(y);
    return { x: X(d), y, zi: Math.max(zT, s) - 0.015, w: sided(R, d), h: mould(R, d), onSide: s > zT };
  };
  return { T, W, X, Y, D, FT, f, kneeTh, dFig, dHair, dKnee, dTimb, dBeak, upTop, kneeTop, mainTop, mainZ, mould, sided, timber, railAt, sideZ, hKnee, hScroll, hMain, CL };
}
/* a timber of rectangular section swept through rows of four corners, capped, wound to face out */
function sweptTimber(rows) {
  const pos = [], idx = [], n = rows.length;
  for (const r of rows) for (const p of r) pos.push(p[0], p[1], p[2]);
  for (let k = 0; k + 1 < n; k++) for (let j = 0; j < 4; j++) { const a = k * 4 + j, b = k * 4 + (j + 1) % 4, c = a + 4, d = b + 4; idx.push(a, b, c, b, d, c); }
  idx.push(0, 2, 1, 0, 3, 2); const e = (n - 1) * 4; idx.push(e, e + 1, e + 2, e, e + 2, e + 3);
  let vol = 0; const P = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  for (let t = 0; t < idx.length; t += 3) { const a = P(idx[t]), b = P(idx[t + 1]), c = P(idx[t + 2]);
    vol += a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]); }
  if (vol < 0) for (let t = 0; t < idx.length; t += 3) { const q = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = q; }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals();
  return g;
}
function buildHeadTable(S, H, group, mats, LY) {
  const { T, W, X, Y, FT, f } = LY, g = new THREE.Group(), read = { kind: 'headTable', timbers: [], rails: {}, ledges: 0 };
  const put = (geo, mat, kind, extra) => { const m = new THREE.Mesh(geo, mat); m.userData.headPart = Object.assign({ kind }, extra || {}); m.userData.solid = true; g.add(m); return m; };
  const box = (x, y, z, w, h) => [[x, y - h / 2, z - w / 2], [x, y + h / 2, z - w / 2], [x, y + h / 2, z + w / 2], [x, y - h / 2, z + w / 2]];
  const pale = mats.woodPale, dark = mats.woodDark;
  const flip = (rows, sgn) => sgn > 0 ? rows : rows.map(r => r.map(p => [p[0], p[1], -p[2]]));
  /* THE RAILS, each tapering from its after to its fore end */
  for (const sgn of [-1, 1]) {
    const mr = []; for (let k = 0; k <= 90; k++) { const d = LY.dBeak - 0.5 + (LY.dHair - LY.dBeak + 0.5) * k / 90, w = LY.sided(T.mainRail, d), h = LY.mould(T.mainRail, d), z = LY.mainZ(d), y = LY.Y(LY.mainTop(d)), x = X(d);
      const s = (LY.Y(LY.mainTop(d + 0.05)) - LY.Y(LY.mainTop(d - 0.05))) / (0.1 * FT), c = 1 / Math.hypot(1, s), nx = h * s * c, ny = -h * c;   // moulded square to its own run
      mr.push([[x, y, z - w], [x, y, z], [x + nx, y + ny, z], [x + nx, y + ny, z - w]]); }
    put(sweptTimber(flip(mr, sgn)), pale, 'mainRail', { sgn });
    for (const which of ['middleRail', 'lowerRail']) {
      const rows = []; let hit = null;
      for (let k = 0; k <= 70; k++) { const d = LY.dHair - 0.6 + (LY.dBeak + 1.2 - LY.dHair + 0.6) * k / 70, q = LY.railAt(which, d);
        rows.push([[q.x, q.y - q.h / 2, q.zi], [q.x, q.y + q.h / 2, q.zi], [q.x, q.y + q.h / 2, q.zi + q.w], [q.x, q.y - q.h / 2, q.zi + q.w]]);
        if (q.onSide && d < -1) { hit = hit === null ? d : hit; if (which === 'lowerRail' && d < hit - 1.0) break; } }
      put(sweptTimber(flip(rows, sgn)), pale, which, { sgn }); read.rails[which] = { aftD: hit };
    }
    /* THE HEAD TIMBERS: three afore the stem and one abaft it, evenly spaced (Book II) */
    [LY.dTimb, LY.dTimb / 2, 0.35, -LY.dTimb / 2].forEach((d, k) => {
      const tm = LY.timber(d), w = f(T.timbersSidedFt[Math.min(2, k === 3 ? 0 : 2 - k)]) * FT, rows = [], x = tm.x;
      for (let j = 0; j <= 14; j++) { const p = tm.at(j / 14), q = tm.at(Math.min(1, j / 14 + 0.02)), o = tm.at(Math.max(0, j / 14 - 0.02)), tz = q[0] - o[0], ty = q[1] - o[1], l = Math.hypot(tz, ty), mz = -ty / l * 0.16, my = tz / l * 0.16;
        const ins = d < 0 ? Math.max(p[0], LY.sideZ(x, p[1]) + 0.01) : p[0];
        rows.push([[x - w / 2, p[1], ins], [x + w / 2, p[1], ins], [x + w / 2, p[1] + my, Math.max(0.02, ins + mz)], [x - w / 2, p[1] + my, Math.max(0.02, ins + mz)]]); }
      if (!(d < 0)) { put(sweptTimber(flip(rows, sgn)), pale, 'headTimber', { sgn, d }); read.timbers.push(+d.toFixed(2)); }
    });
    /* THE HAIR-BRACKET: from the upper cheek's fore end up to the scroll behind the figure */
    const hb = [], d0 = S.cheeks.armKneeM / FT * 0.8, h0 = LY.W.hOf(LY.CL.lowerSide('upper', LY.CL.yT + S.cheeks.kneeRisePerM * d0 * FT + S.cheeks.kneeCurve * d0 * d0 * FT * FT) + 0.1);
    const hc = pchip([{ u: d0, r: h0 }, { u: d0 + 2.4, r: h0 + 0.9 }, { u: LY.dHair - 1.6, r: LY.hKnee - 0.4 }, { u: LY.dHair - 0.1, r: LY.hScroll - 1.2 }, { u: LY.dHair + 0.25, r: LY.hScroll }]);
    for (let k = 0; k <= 30; k++) { const d = d0 + (LY.dHair + 0.25 - d0) * k / 30; hb.push(box(X(d), Y(hc(d)), LY.kneeTh / 2 * (1 - 0.3 * k / 30) + 0.05, 0.12, 0.16)); }
    put(sweptTimber(flip(hb, sgn)), pale, 'hairBracket', { sgn });
    /* THE BOOMKIN: out over the middle head timber at 36° to the middle line, its heel against the knight-head, long enough
       to plumb the fore yard's arm when braced sharp */
    const fore = S.masts[0], xm = (fore.at - 0.5) * S.lwl + H.rake(fore.at), half = T.foreYardHalfM, a = 36 * Math.PI / 180, xo = xm - half * Math.cos(a), bk = [];
    const z0 = 0.5, xh = X(0.2), yh = Y(LY.hMain) + 0.22;
    for (let k = 0; k <= 12; k++) { const t = k / 12, x = xh + (xo - xh) * t, q = 1 - t / 4, w = f(T.boomkinFt[0]) * FT * q * 0.5, h = f(T.boomkinFt[1]) * FT * q * 0.5;
      bk.push([[x, yh + 0.25 * t - h, z0 + (xh - x) * Math.tan(a) - w], [x, yh + 0.25 * t + h, z0 + (xh - x) * Math.tan(a) - w], [x, yh + 0.25 * t + h, z0 + (xh - x) * Math.tan(a) + w], [x, yh + 0.25 * t - h, z0 + (xh - x) * Math.tan(a) + w]]); }
    put(sweptTimber(flip(bk, sgn)), dark, 'boomkin', { sgn, tipX: +xo.toFixed(3) });
    /* THE SEATS OF EASE: two a side, afore and abaft the boomkin (Book II); their size is the class's */
    for (const d of [2.2, -2.6]) { const z = Math.min(LY.mainZ(d) - 0.55, 2.6), s = new THREE.BoxGeometry(0.42, 0.42, 0.7); s.translate(X(d), Y(LY.hMain) + 0.12, sgn * z); put(s, pale, 'seat', { sgn }); }
  }
  /* THE FLAT: ledges laid athwart from rail to rail, 3 in broad and 2½ in deep, an opening of their own breadth between */
  const lw = f(T.ledgeFt[0]) * FT, lh = f(T.ledgeFt[1]) * FT, xs = [];
  for (let d = LY.dBeak + 2.6; d < LY.dTimb - 0.1; d += 2 * lw / FT) xs.push(d);
  const parts = [];
  for (const d of xs) { const zi = LY.mainZ(d) - LY.sided(T.mainRail, d) + 0.03, y = Y(LY.mainTop(Math.max(d, LY.dBeak + 2.6))) - 0.10; const b = new THREE.BoxGeometry(lw, lh, 2 * zi); b.translate(X(d), y, 0); parts.push(b); }
  for (const s of [-1, 1]) { const b = new THREE.BoxGeometry((LY.dTimb - 0.2) * FT, f(T.carlingFt[1]) * FT, f(T.carlingFt[0]) * FT); b.translate(X((LY.dTimb + 0.2) / 2), Y(LY.hMain) - 0.10 - lh / 2 - f(T.carlingFt[1]) * FT / 2, s * 0.5); parts.push(b); }
  put(mergeHeadBoxes(parts), pale, 'flat', { n: xs.length }); read.ledges = xs.length;
  /* THE FIGURE: Steel gives its reach and the height of its head; the shape is the class's, a draped half-length figure */
  { const b0 = [X(LY.dHair + 0.5), Y(LY.hKnee) - 0.1], b1 = [X(LY.dFig - 0.95), Y(f(T.figureTopFt)) - 0.42], prof = [[0, 0.16], [0.10, 0.30], [0.24, 0.24], [0.38, 0.20], [0.52, 0.27], [0.66, 0.33], [0.78, 0.31], [0.88, 0.12], [1.0, 0.10]], rows = [], N = 14, pos = [], idx = [];
    const P = t => [b0[0] + (b1[0] - b0[0]) * (t < 0.5 ? t * 1.3 : 0.65 + (t - 0.5) * 0.7), b0[1] + (b1[1] - b0[1]) * t];
    prof.forEach(([t, r]) => { const p = P(t); for (let j = 0; j < N; j++) { const a = j / N * Math.PI * 2; pos.push(p[0] + Math.cos(a) * r * 1.05, p[1] + 0.10 * Math.cos(a) * -r, Math.sin(a) * r * (t > 0.6 && t < 0.85 ? 1.15 : 0.95)); } });
    for (let k = 0; k + 1 < prof.length; k++) for (let j = 0; j < N; j++) { const a = k * N + j, b = k * N + (j + 1) % N; idx.push(a, a + N, b, b, a + N, b + N); }
    const base = pos.length / 3; pos.push(P(0)[0], P(0)[1], 0); for (let j = 0; j < N; j++) idx.push(base, j, (j + 1) % N);
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setIndex(idx); fg.computeVertexNormals();
    const gilt = new THREE.MeshStandardMaterial({ color: 0xa8864a, roughness: 0.72 });
    put(fg, gilt, 'figure');
    const hd = new THREE.SphereGeometry(0.24, 14, 12); hd.scale(1, 1.18, 0.92); hd.translate(b1[0], Y(f(T.figureTopFt)) - 0.24 * 1.18, 0); put(hd, gilt, 'figureHead');
    for (const s of [-1, 1]) { const A = P(0.74), arm = sweptTimber([[0, 0.34, 0.0, 0.0], [0.3, 0.40, -0.18, 0.10], [0.62, 0.30, -0.34, 0.36]].map(q => box(A[0] - q[3], A[1] + q[2] * 1.4, s * q[1], 0.13, 0.15))); put(arm, gilt, 'figureArm', { sgn: s }); }
  }
  /* THE GAMMONING: two, round the spar and through the mortises in the knee */
  const BS = bowspritOf(S, H);
  for (const d of [2.2, 5.2]) { const x = X(d), ya = BS.y0 + Math.tan(BS.steeve) * (BS.x0 - x), top = ya + S.beam * 0.020 + 0.06, bot = Y(LY.kneeTop(d)) - 0.35, pts = [];
    for (let i = 0; i <= 7 * 20; i++) { const a = i / 20 * Math.PI * 2; pts.push(new THREE.Vector3(x - 0.18 + 0.36 * i / 140, (top + bot) / 2 + (top - bot) / 2 * Math.cos(a), Math.sin(a) * (Math.cos(a) > 0 ? S.beam * 0.020 + 0.05 : LY.kneeTh / 2 + 0.05))); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 280, 0.035, 5, false), mats.ropeSolid); m.userData.headPart = { kind: 'gammoning', d }; g.add(m); }
  S.__headTable = read;
  group.add(tag(g, 'head'));
}
function mergeHeadBoxes(parts) {
  const pos = [], nor = [];
  for (const p of parts) { const q = p.index ? p.toNonIndexed() : p; pos.push(...q.attributes.position.array); nor.push(...q.attributes.normal.array); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}

/* ── THE BEAKHEAD (islands.list[].beakhead, round 389, the 74) ────────────────────────────────────────────────────
   "The short platform at the fore part of the upper deck" (Steel's glossary). The forecastle ends at a flat bulkhead across
   the ship, 7 ft 6 in abaft the foreside of the stem; before it, over the level of the main rail, there is no side. The
   planking, the capping and the wales are cut there, and the platform is laid on the cut. The bulkhead is deal on stanchions
   spaced as Folio XLVIII has them: from the side, a round-house 3 ft 0 in in the clear, a chase port 2 ft 6 in, and 2 ft 6 in
   between the rest; over its planksheer a fife rail with an opening of 11 in. A door stands in the space each side of the
   bowsprit, from the platform. */
function clipBeak(geo, xB, yF) {                        // the uncut triangles keep the mesh's own vertices
  const src = geo, names = Object.keys(src.attributes), sz = names.map(n => src.attributes[n].itemSize), nv = src.attributes.position.count, ix = src.index ? src.index.array : Uint32Array.from({ length: nv }, (_, i) => i);
  const add = names.map(() => []), keep = []; let cut = 0, next = nv;
  const V = i => names.map((nm, k) => { const a = src.attributes[nm], o = []; for (let c = 0; c < sz[k]; c++) o.push(a.array[i * sz[k] + c]); return o; });
  const ip = names.indexOf('position'), P = src.attributes.position, gone = i => P.getX(i) < xB && P.getY(i) > yF, mix = (a, b, t) => a.map((A, k) => A.map((q, c) => q + (b[k][c] - q) * t));
  const half = (poly, f) => { const r = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a[ip]), fb = f(b[ip]); if (fa >= 0) r.push(a); if ((fa >= 0) !== (fb >= 0)) r.push(mix(a, b, fa / (fa - fb))); } return r; };
  const emit = poly => { if (poly.length < 3) return; const base = next; for (const v of poly) { v.forEach((o, j) => add[j].push(...o)); next++; } for (let k = 1; k + 1 < poly.length; k++) keep.push(base, base + k, base + k + 1); };
  for (let t = 0; t < ix.length; t += 3) {
    if (!gone(ix[t]) && !gone(ix[t + 1]) && !gone(ix[t + 2])) { keep.push(ix[t], ix[t + 1], ix[t + 2]); continue; }
    cut++; const tri = [V(ix[t]), V(ix[t + 1]), V(ix[t + 2])]; emit(half(tri, q => q[0] - xB)); emit(half(half(tri, q => xB - q[0]), q => yF - q[1]));
  }
  if (!cut) return null;
  /* vertices no triangle uses any more are dropped, so nothing in the mesh stands where the side was cut */
  const map = new Map(), idx = keep.map(i => { let m = map.get(i); if (m === undefined) { m = map.size; map.set(i, m); } return m; }), g = new THREE.BufferGeometry();
  names.forEach((nm, k) => { const a = src.attributes[nm].array, o = new Float32Array(map.size * sz[k]); for (const [i, m] of map) for (let c = 0; c < sz[k]; c++) o[m * sz[k] + c] = i < nv ? a[i * sz[k] + c] : add[k][(i - nv) * sz[k] + c]; g.setAttribute(nm, new THREE.BufferAttribute(o, sz[k])); });
  g.setIndex(idx); return g;
}
function buildBeakhead(S, H, group, hullMat, mats, LY) {
  const isl = (S.islands && S.islands.list || []).find(i => i.beakhead); if (!isl) return;
  const { T, X, Y, FT, f } = LY, B = isl.beakhead, xB = (isl.u[0] - 0.5) * S.lwl + H.rake(isl.u[0]), lh = f(T.ledgeFt[1]) * FT, yF = Y(LY.hMain) - 0.10 - lh / 2;
  const KEYS = new Set(['planking', 'rail', 'wale']), keyOf = o => { for (let p = o; p; p = p.parent) if (p.userData && p.userData.part) return p.userData.part.key; return null; };
  group.traverse(o => { if (!o.isMesh || !KEYS.has(keyOf(o)) || !o.geometry.attributes.position) return; const g = clipBeak(o.geometry, xB, yF); if (g) { o.geometry = g; o.userData.beakCut = true; } });
  /* the platform, 3 in plank on the cut's edge */
  const edge = []; for (let k = 0; k <= 40; k++) { const x = xB + (X(0) + 0.46 - xB) * Math.pow(k / 40, 0.6); edge.push([x, Math.max(0.14, LY.sideZ(x, yF))]); }
  const pos = [], nor = [], th = B.flatM; for (let k = 0; k + 1 < edge.length; k++) { const [x0, z0] = edge[k], [x1, z1] = edge[k + 1];
    for (const [y, n] of [[yF, 1], [yF - th, -1]]) { const q = [[x0, y, -z0], [x0, y, z0], [x1, y, z1], [x1, y, -z1]], o = n > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]; for (const i of o) { pos.push(...q[i]); nor.push(0, n, 0); } } }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  const g = new THREE.Group(), put = (geo, mat, kind, extra) => { const m = new THREE.Mesh(geo, mat); m.userData.beak = Object.assign({ kind }, extra || {}); m.userData.solid = kind !== 'flat'; g.add(m); return m; };
  const flatMat = mats.woodPale.clone(); flatMat.side = THREE.DoubleSide; put(pg, flatMat, 'flat', { y: +yF.toFixed(3) });
  /* the bulkhead: from the platform to the planksheer, as broad as the side at each height */
  const yTop = H.islandTop(isl.u[0] + 1e-6), yDk = H.islandDeck(isl.u[0] + 1e-6), yPS = yDk + B.planksheerM, half = y => y > H.sheer(isl.u[0]) ? sideOver(S, H, isl.u[0], y) : LY.sideZ(xB + 0.01, y);
  const wall = [], wn = [], NY = 16, box = (x, y, z, w, h, d) => { const b = new THREE.BoxGeometry(w, h, d); b.translate(x, y, z); return b; };
  for (let k = 0; k < NY; k++) { const y0 = yF + (yPS - yF) * k / NY, y1 = yF + (yPS - yF) * (k + 1) / NY, z0 = half(y0) - 0.02, z1 = half(y1) - 0.02;
    for (const [dx, n] of [[-B.dealM, -1], [B.stanchionM + B.dealM, 1]]) { const q = [[xB + dx, y0, -z0], [xB + dx, y0, z0], [xB + dx, y1, z1], [xB + dx, y1, -z1]]; for (const i of n < 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { wall.push(...q[i]); wn.push(n, 0, 0); } } }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wall, 3)); wg.setAttribute('normal', new THREE.Float32BufferAttribute(wn, 3));
  const wm = new THREE.MeshStandardMaterial({ color: 0x6f5a3c, roughness: 0.85, side: THREE.DoubleSide }), dark = new THREE.MeshStandardMaterial({ color: 0x241b12, roughness: 0.9 });
  put(wg, wm, 'bulkhead', { x: +xB.toFixed(3), yLo: +yF.toFixed(3), yHi: +yPS.toFixed(3) });
  const zs = half(yF + 1.0) - 0.10, sq = B.stanchionM, st = []; let z = zs - sq / 2; const spaces = [B.roundHouseM, B.chasePortM];
  st.push(z); for (let k = 0; z - (spaces[k] || B.otherM) - sq > 0.45; k++) { z -= (spaces[k] || B.otherM) + sq; st.push(z); }
  const parts = [], rails = []; for (const s of [-1, 1]) for (const q of st) { const yHi = yPS + B.fifeOpenM + B.fifeThickM + B.headM; parts.push(box(xB - B.dealM - 0.03, (yF + yHi) / 2, s * q, 0.10, yHi - yF, sq)); }
  put(mergeHeadBoxes(parts), mats.woodPale, 'stanchions', { z: st.map(q => +q.toFixed(3)) });
  for (const [y, t] of [[yPS + B.planksheerThickM / 2, B.planksheerThickM], [yPS + B.fifeOpenM + B.planksheerThickM + B.fifeThickM / 2, B.fifeThickM]]) rails.push(box(xB, y, 0, 0.30, t, 2 * (half(y) - 0.02)));
  put(mergeHeadBoxes(rails), mats.woodPale, 'rails');
  const doors = [], ports = []; for (const s of [-1, 1]) { const zd = (st[2] + st[3 < st.length ? 3 : 2]) / 2, zp = (st[1] + st[2]) / 2; if (st.length > 3) doors.push(box(xB - B.dealM - 0.012, yF + 0.80, s * zd, 0.02, 1.55, Math.abs(st[2] - st[3]) - sq - 0.04)); ports.push(box(xB - B.dealM - 0.012, yF + 0.85, s * zp, 0.02, 0.62, B.chasePortM - 0.06)); }
  if (doors.length) put(mergeHeadBoxes(doors), mats.woodDark, 'doors'); put(mergeHeadBoxes(ports), dark, 'chasePorts');
  /* the round-houses: a half-round closet at each side, 3 ft in the clear, from the platform to the planksheer */
  for (const s of [-1, 1]) { const zc = (st[0] + st[1]) / 2, r = B.roundHouseM / 2, c = new THREE.CylinderGeometry(r, r, 1.9, 18, 1, false, Math.PI, Math.PI); c.translate(xB - B.dealM, yF + 0.95, s * zc);
    put(c, mats.woodPale, 'roundHouse', { sgn: s }); }
  S.__beakhead = { xB: +xB.toFixed(3), yF: +yF.toFixed(3), yPS: +yPS.toFixed(3), st: st.map(q => +q.toFixed(3)), yDk: +yDk.toFixed(3), yTop: +yTop.toFixed(3) };
  group.add(tag(g, 'head', 'Beakhead', B.what));
}
