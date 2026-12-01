import sys
src,dst=sys.argv[1:3]; t=open(src).read(); D='/Users/augustgweon/Ships/build/staging/r389/scripts/'
def rep(a,b,n=1):
    global t
    assert t.count(a)==n,(t.count(a),a[:90]); t=t.replace(a,b)
hw=open(D+'headwork.js').read(); k=hw.index('/* ── THE HEAD, FROM A TABLE')
rep("function stemLineOf(S) {\n", hw[:k]+"function stemLineOf(S) {\n  const SW = stemSweep(S);\n  if (SW) {                                          // round 389: the planking ends at the after side of the swept stem\n    const at = y => [SW.foreX(y) + SW.mouldM, y, 0], yFoot = -S.draught * Math.max(0.06, 1 - (S.riseF || 0)) - 0.055 * S.draught - 0.02;\n    const offAt = z => at(z)[0] + S.lwl / 2, kOf = u => Math.max(0, (S.forefoot - u) / S.forefoot), xOf = (u, z) => (u - 0.5) * S.lwl + offAt(z) * kOf(u) * kOf(u);\n    const uAtX = (x, z) => { if (x < xOf(0, z)) return null; if (x >= xOf(S.forefoot, z)) return x / S.lwl + 0.5;\n      let lo = 0, hi = S.forefoot; for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if (xOf(m, z) < x) lo = m; else hi = m; } return (lo + hi) / 2; };\n    return { tan: 0, yFoot, yHead: SW.yHead, at, xFoot: at(yFoot)[0], datumX: null, offAt, kOf, uAtX, swept: SW, sidedM: S.stem.sidedM };\n  }\n")
rep("function buildHead(S, group, mats) {\n", hw[k:]+"function buildHead(S, group, mats) {\n")
# the stem's timber at its own moulding and siding
rep("    const x0 = p[0] + (inset - 1) * t, x1 = p[0] + (inset + 1) * t;\n", "    const swM = SPL && SPL.swept ? SPL.swept.mouldM : 0;   // round 389: at the table's moulding, its after side on the planking's end\n    const x0 = swM ? p[0] - swM : p[0] + (inset - 1) * t, x1 = swM ? p[0] + 0.25 : p[0] + (inset + 1) * t;\n")
rep("    let sF = sided, sA = sided;\n", "    let sF = sided, sA = sided;\n    if (swM) { const R = SPL.sidedM, k = Math.max(0, Math.min(1, (p[1] - R.lowY) / Math.max(0.01, SPL.yHead - R.lowY))); sF = sA = (p[1] < R.lowY ? R.keel + (R.low - R.keel) * Math.max(0, (p[1] - SPL.yFoot) / (R.lowY - SPL.yFoot)) : R.low + (R.head - R.low) * k) / 2; }\n")
rep("const KNEE_TH = S => S.beam * 0.035;","const KNEE_TH = S => S.headTable ? (S.headTable.kneeSidedFt[0][0] + S.headTable.kneeSidedFt[0][1] / 12) * 0.3048 : S.beam * 0.035;")
# bowsprit
rep("""    const u0 = 0.02;
    const x0 = -L / 2 + H.rake(u0);
    const len = L * S.bowsprit;""","""    const u0 = 0.02, BSP = bowspritOf(S, H);            // round 389: one place says where the spar leaves the ship
    const x0 = BSP.x0;
    const len = L * S.bowsprit;""")
rep("    const spritDeck = islS && islS.spritHeel !== 'main' ? H.islandDeck(u0) : deckAt(u0);\n    const steeve = (S.steeve || 22) * Math.PI / 180;\n    const bg = new THREE.CylinderGeometry(B * 0.010, B * 0.020, len, 16);\n",
"    const spritDeck = BSP.heelM ? BSP.y0 : islS && islS.spritHeel !== 'main' ? H.islandDeck(u0) : deckAt(u0);\n    const steeve = BSP.steeve;\n    const bg = new THREE.CylinderGeometry(B * 0.010, B * 0.020, len, 16);\n    if (BSP.heelM) { const hg = new THREE.Mesh(new THREE.CylinderGeometry(B * 0.020, B * 0.020, BSP.heelM, 16), woodDark);\n      hg.rotation.z = Math.PI / 2 - steeve; hg.position.set(x0 + Math.cos(steeve) * BSP.heelM / 2, spritDeck - Math.sin(steeve) * BSP.heelM / 2, 0); hg.userData.spritHeel = BSP.heelM; group.add(tag(hg, 'bowsprit', 'Bowsprit, its heel inboard')); }\n")
rep("      const stemFoot = new THREE.Vector3(x0 + B * 0.03, 0.5, 0);\n","      const bobX = BSP.heelM ? headLayout(S, H) : null;     // round 389: through the holes in the knee of the head\n      const stemFoot = bobX ? new THREE.Vector3(bobX.X(S.headTable.bobstayAtFt[0]), bobX.Y(S.headTable.bobstayAtFt[1]), 0) : new THREE.Vector3(x0 + B * 0.03, 0.5, 0);\n")
rep("  const steeve = (S.steeve || 22) * Math.PI / 180, len = L * (S.bowsprit || 0), x0 = -L / 2 + H.rake(0.02);\n  const isl = H.islandOf(0.02), sd = isl && isl.spritHeel !== 'main' ? H.islandDeck(0.02) : H.deck(0.02);\n",
"  const { steeve, x0, y0: sd } = bowspritOf(S, H), len = L * (S.bowsprit || 0);\n")
rep("  const x0 = -L / 2 + H.rake(0.02);\n  const y0 = H.sheer(0.02);\n  const steeve = (S.steeve || 22) * Math.PI / 180;\n",
"  const HL = S.headTable ? headLayout(S, H) : null, BSP = HL ? bowspritOf(S, H) : null;\n  const x0 = BSP ? BSP.x0 : -L / 2 + H.rake(0.02);\n  const y0 = BSP ? BSP.y0 : H.sheer(0.02);\n  const steeve = BSP ? BSP.steeve : (S.steeve || 22) * Math.PI / 180;\n")
rep("  const shape = new THREE.Shape();\n  shape.moveTo(base[0], base[1]);\n","""  const shape = new THREE.Shape();
  if (HL) {
    /* round 389: the knee of the head as the table gives it. Its upper edge is cut down to the upper cheek and rises to the
       figure's foot; its foreside falls in a serpentine line to the stem about six feet under the load waterline (Book II)
       and spreads again into the gripe. */
    const { X, Y, W: SW } = HL, at = (d, h) => [SW.foreX(Y(h)) - d * HL.FT, Y(h)], F = S.headTable.kneeForeLineFt;
    const back = []; for (let k = 0; k <= 24; k++) { const h = F[F.length - 1][1] + (HL.upTop + S.headTable.cutDownFt - F[F.length - 1][1]) * k / 24; back.push([SW.foreX(Y(h)) + 0.06, Y(h)]); }
    const fp = pchip(F.map(q => ({ u: q[1], r: q[0] })).sort((p, q) => p.u - q.u)), hi = F[0][1], lo = F[F.length - 1][1];
    shape.moveTo(back[0][0], back[0][1]); for (const p of back) shape.lineTo(p[0], p[1]);
    for (let k = 0; k <= 24; k++) { const d = HL.dKnee * k / 24; shape.lineTo(X(d), Y(HL.kneeTop(d))); }
    for (let k = 0; k <= 40; k++) { const h = hi + (lo - hi) * k / 40, p = at(fp(h), h); shape.lineTo(p[0], p[1]); }
  } else {
  shape.moveTo(base[0], base[1]);
""")
rep("  shape.quadraticCurveTo(base[0] - L * 0.004, base[1] + B * 0.01, base[0], base[1]);\n","  shape.quadraticCurveTo(base[0] - L * 0.004, base[1] + B * 0.01, base[0], base[1]);\n  }\n")
rep("    new THREE.ExtrudeGeometry(shape, { depth: kneeTh, bevelEnabled: false }), mats.woodPale);\n  knee.position.z = -kneeTh / 2;\n",
"""    new THREE.ExtrudeGeometry(shape, { depth: kneeTh, bevelEnabled: false }), HL ? mats.woodDark : mats.woodPale);
  if (HL) {                                             // sided 1 ft 4½ in at the stem and 5 in at the fore end
    const a = knee.geometry.attributes.position, th1 = (S.headTable.kneeSidedFt[1][0] + S.headTable.kneeSidedFt[1][1] / 12) * 0.3048;
    for (let i = 0; i < a.count; i++) { const k = Math.max(0, Math.min(1, HL.D(a.getX(i)) / HL.dKnee)), z = a.getZ(i) - kneeTh / 2; a.setZ(i, kneeTh / 2 + z * (1 - k + k * th1 / kneeTh)); }
    knee.userData.headPart = { kind: 'knee' };
  }
  knee.position.z = -kneeTh / 2;
""")
rep("      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, railR, 6, false), mats.woodPale));\n      side.push(curve);\n",
"""      if (HL) { const pts = []; for (let k = 0; k <= 40; k++) { const d = HL.dBeak + 2 + (HL.dHair - HL.dBeak - 2) * k / 40; pts.push(new THREE.Vector3(HL.X(d), HL.Y(HL.mainTop(d)) - railR, sgn * HL.mainZ(d))); } side.push(new THREE.CatmullRomCurve3(pts)); continue; }
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, railR, 6, false), mats.woodPale));
      side.push(curve);
""")
rep("  if (grade >= 2) {\n    /* timbers and platform live FORWARD","  if (HL) { group.add(tag(g, 'head')); buildHeadTable(S, H, group, mats, HL); return; }\n  if (grade >= 2) {\n    /* timbers and platform live FORWARD")
rep("  group.add(tag(g, 'head'));\n}\nfunction mergeHeadBoxes","  group.add(tag(g, 'head'));\n}\nfunction mergeHeadBoxes")
rep("  if (FINE) buildHead(S, group, mats);\n","  if (FINE) buildHead(S, group, mats);\n  if (FINE && S.headTable) buildBeakhead(S, hullSurface(S), group, hullMat, mats, headLayout(S, hullSurface(S)));\n")
rep("          && ((same(p.u, u1) && !closedAft) || (same(p.u, u0) && !closedFwd))) {","          && ((same(p.u, u1) && !closedAft) || (same(p.u, u0) && !closedFwd && !isl.beakhead))) {")
rep("      pathW.push({ ...p, hi: top(p.u) });\n","      pathW.push({ ...p, hi: top(p.u) });\n      if (isl.beakhead && q && Math.abs(q.u - p.u) < 1e-9 && Math.sign(q.z) !== Math.sign(p.z) && Math.abs(p.u - u0) < 1e-9) pathW.push({ ...p, hi: H.sheer(u0) }, { ...q, hi: H.sheer(u0) });   // r389: the beakhead's bulkhead is buildBeakhead's\n")
rep("    const ends = [...(u0 > 0 ? [-1] : []), ...(u1 < 1 ? [1] : [])];\n    for (const w of ends) {\n      /* both","    const ends = [...(u0 > 0 && !isl.beakhead ? [-1] : []), ...(u1 < 1 ? [1] : [])];   // r389: the beakhead's bulkhead closes the fore end\n    for (const w of ends) {\n      /* both")
rep("      if (ends.length === 2) { v.endOff = 0;","      if (ends.length === 2 || isl.beakhead) { v.endOff = 0;")
open(dst,'w').write(t)
