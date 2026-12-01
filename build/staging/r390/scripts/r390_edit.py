import sys
src=open(sys.argv[1],encoding='utf8').read()
def rep(a,b,n=1):
    global src
    assert src.count(a)==n,(src.count(a),a[:90])
    src=src.replace(a,b)
gear=open('gear.js',encoding='utf8').read()
# 1 the module
rep("function buildHeadTable(S, H, group, mats, LY) {", gear+"function buildHeadTable(S, H, group, mats, LY) {")
# 2 bowspritOf
rep("""  const W = stemSweep(S), B = S.beam;
  if (W && S.bowspritStiveIn) {""","""  const W = stemSweep(S), B = S.beam, G = spritOf(S, H);
  if (G) return { x0: G.x0, y0: G.y0, steeve: G.steeve, heelM: G.bed, G };      // round 390
  if (W && S.bowspritStiveIn) {""")
# 3 the spar, bobstay and headsails in buildRig
rep("    const len = L * S.bowsprit;\n    /* the sprit's heel","    const SG = BSP.G || null, len = SG ? SG.len : L * S.bowsprit;\n    /* the sprit's heel")
rep("    const bg = new THREE.CylinderGeometry(B * 0.010, B * 0.020, len, 16);\n    if (BSP.heelM) {","""    const bg = SG ? sparGeometry(SG, Array.from({ length: 13 }, (_, k) => [len * k / 12, 0, SG.R(len * k / 12)])) : new THREE.CylinderGeometry(B * 0.010, B * 0.020, len, 16);
    if (SG) { const hm = new THREE.Mesh(sparGeometry(SG, Array.from({ length: 5 }, (_, k) => [-SG.bed * (1 - k / 4), 0, SG.R(-SG.bed * (1 - k / 4))])), woodDark); hm.userData.spritHeel = SG.bed; group.add(tag(hm, 'bowsprit', 'Bowsprit, its heel inboard')); }
    else if (BSP.heelM) {""")
rep("""    bm.rotation.z = Math.PI / 2 - steeve;
    bm.position.set(x0 - Math.cos(steeve) * len / 2,
                    spritDeck + Math.sin(steeve) * len / 2, 0);
    group.add(tag(bm, 'bowsprit'));""","""    if (!SG) { bm.rotation.z = Math.PI / 2 - steeve;
      bm.position.set(x0 - Math.cos(steeve) * len / 2,
                    spritDeck + Math.sin(steeve) * len / 2, 0); }
    group.add(tag(bm, 'bowsprit'));
    if (SG) buildSpritGear(S, H, group, mats, SG);""")
rep("    if (S.headsails) {\n      const bobX = BSP.heelM","    if (S.headsails && !SG) {\n      const bobX = BSP.heelM")
rep("        const tack = spritAt(0.10 + 0.86 * t);\n","""        /* round 390: with a jib-boom the jib's tack is on the traveller at its end and the fore topmast staysail's on the
           bowsprit within the cap; both stays come from the fore topmast's head */
        const jib = SG && k === n - 1, sTack = !SG ? 0 : jib ? SG.s0 + (SG.s1 - SG.s0) * 0.95 : SG.len * 0.90;
        const tackV = SG ? SG.at(sTack, jib ? SG.off + SG.rj(sTack) + 0.06 : SG.overBoom(sTack) + 0.06) : null;
        const tack = SG ? [tackV.x, tackV.y] : spritAt(0.10 + 0.86 * t);
""")
rep("        const headY = hounds + (truck - hounds) * t;\n","        const headY = hounds + (truck - hounds) * (SG ? (n === 1 ? 1 : 0.72 + 0.28 * t) : t);\n")
rep("          const bA = spritAt(Math.max(0.02, fT - halfF)), bB = spritAt(Math.min(0.98, fT + halfF));","""          const onSpar = sq => { const p = SG.at(sq, SG.overBoom(sq) + 0.10 - B * 0.012 / Math.cos(steeve)); return [p.x, p.y]; };
          const bA = SG ? onSpar(sTack - 2.6) : spritAt(Math.max(0.02, fT - halfF)), bB = SG ? onSpar(sTack - 0.1) : spritAt(Math.min(0.98, fT + halfF));""")
# 4 stays
rep("len = L * (S.bowsprit || 0);\n  const sprit = f => ({ p: V(","len = L * (S.bowsprit || 0), SG = bowspritOf(S, H).G || null;\n  const sprit = f => SG ? { p: SG.at(f * SG.len), r: SG.R(f * SG.len), s: f * SG.len } : ({ p: V(")
rep("""        S1.pts = [head, hearts(a.p, a.r, head)];
      } else if (q.on === 'stem') {""","""        if (SG && a.s > SG.s0) {
          /* round 390: the jib-boom's heel lies on the spar here. The hearts stand over the boom, and the collar's two
             parts come down on each side of it and go round the bowsprit */
          const A = SG.at(a.s, SG.off + SG.rj(a.s)); S1.pts = [head, hearts(A, 0.03, head)];
          for (const s of [-1, 1]) { const rr2 = st.collarM / (2 * Math.PI); S1.legs.push({ a: S1.fit[0].p.clone().add(V(0, 0, s * st.heartM * 0.42)), mid: SG.at(a.s, SG.off * 0.5, s * (Math.max(a.r, SG.rj(a.s)) + rr2 + 0.02)), b: SG.at(a.s, 0, s * (a.r + rr2)), rr: rr2 }); }
        } else S1.pts = [head, hearts(a.p, a.r, head)];
      } else if (q.on === 'jibBoom') {
        const e = SG ? SG.at(SG.s0 + (SG.s1 - SG.s0) * q.f, SG.off + SG.rj(SG.s0 + (SG.s1 - SG.s0) * q.f) + rr + 0.02) : sprit(0.99).p; lift(S1, m, e); S1.pts = [head, e];
        S1.fit.push({ kind: 'block', p: e.clone(), r: 0.07 });
      } else if (q.on === 'stem') {""")
rep("{ on: 'bees', f, side }     the bees at the side of the bowsprit's end","{ on: 'bees', f, side }     the bees at the side of the bowsprit's end\n *                  { on: 'jibBoom', f }        a thimble in the strap on the jib-boom's end (r390)")
rep("bees: 'led to the bees at the end of the bowsprit',","bees: 'led to the bees at the end of the bowsprit', jibBoom: 'led through a thimble at the end of the jib-boom',")
rep("lift(S1, m, e); S1.pts = [head, e];\n        S1.fit.push({ kind: 'bee',","if (SG && q.side) { const bt = SG.R(SG.len) / 2, zb = SG.R(a.s) * 0.72 + SG.R(SG.len) * 2 / 3 - 0.02; e.copy(SG.at(a.s, SG.R(a.s) * 0.72 + bt * 0.52 + rr, q.side * zb)); }   // round 390: on the bee's upper side\n        lift(S1, m, e); S1.pts = [head, e];\n        if (!SG || !q.side) S1.fit.push({ kind: 'bee',")
# 5 boomkin and the fore tack
rep("function buildHeadTable(S, H, group, mats, LY) {","""/* the boomkin's line: out at 36 degrees to the middle line, as far as the fore yard's arm when braced sharp */
function boomkinOf(S, H, LY) {
  const fore = S.masts[0], xm = (fore.at - 0.5) * S.lwl + H.rake(fore.at), a = 36 * Math.PI / 180, xo = xm - S.headTable.foreYardHalfM * Math.cos(a);
  const z0 = 0.5, xh = LY.X(0.2), yh = LY.Y(LY.hMain) + 0.22;
  return { a, xo, z0, xh, yh, tip: sgn => new THREE.Vector3(xo + 0.12, yh + 0.50, sgn * (z0 + (xh - xo - 0.12) * Math.tan(a))) };
}
function buildHeadTable(S, H, group, mats, LY) {""")
rep("const fore = S.masts[0], xm = (fore.at - 0.5) * S.lwl + H.rake(fore.at), half = T.foreYardHalfM, a = 36 * Math.PI / 180, xo = xm - half * Math.cos(a), bk = [];\n    const z0 = 0.5, xh = X(0.2), yh = Y(LY.hMain) + 0.22;","const { a, xo, z0, xh, yh } = boomkinOf(S, H, LY), bk = [];")
rep("              lead(tacks, clew, u - 0.15, sgn, 'tack');","""              /* round 390: the fore tack goes down to the boomkin's end and in over the beakhead's bulkhead */
              const HT = mi === 0 && S.headTable && !FURLED ? headLayout(S, H) : null;
              if (HT) { const bk = boomkinOf(S, H, HT).tip(sgn), fa = V3(HT.X(HT.dBeak) - 0.05, HT.Y(HT.f(S.headTable.planksheerFt)) + 0.45, sgn * 4.0);
                tacks.push([clew, bk], [bk, fa]); lead(tacks, fa, u - 0.15, sgn, 'tack'); }
              else lead(tacks, clew, u - 0.15, sgn, 'tack');""")
# 6 gammoning takes the spar's own radius
rep("top = ya + S.beam * 0.020 + 0.06, bot","rg = BS.G ? BS.G.R((BS.x0 - x) / Math.cos(BS.steeve)) : S.beam * 0.020, top = ya + (BS.G ? rg / Math.cos(BS.steeve) : rg) + 0.06, bot")
rep("(Math.cos(a) > 0 ? S.beam * 0.020 + 0.05 : LY.kneeTh / 2 + 0.05)","(Math.cos(a) > 0 ? rg + 0.05 : LY.kneeTh / 2 + 0.05)")
rep("  const kneeTopY = spritY(kneeX) - B * 0.020;","  const kneeTopY = spritY(kneeX) - (BSP && BSP.G ? BSP.G.D / 2 : B * 0.020);")
# 7 parts' texts
a=src.index("  head:     { stage: 4, name: 'Head and beakhead',"); b=src.index("  transom:  { stage: 2, name: 'Transom',")
src=src[:a]+"""  head:     { stage: 4, name: 'Head and beakhead',
              what: 'The timbers and rails built out before the stem. The knee of the head carries the figure and takes the '
                  + 'gammoning, the rope that lashes the bowsprit down. The rails and the head timbers carry a floor of '
                  + 'gratings. The crew\\'s privies, the seats of ease, stand on it over the water.' },
"""+src[b:]
a=src.index("  bowsprit: { stage: 4, name: 'Bowsprit',"); b=src.index("  shroud:   { stage: 5, name: 'Shrouds',")
src=src[:a]+"""  bowsprit: { stage: 4, name: 'Bowsprit',
              what: 'A spar that slopes up and forward over the bow. The stays of the fore mast and its topmast are made '
                  + 'fast to it, and they hold those masts against falling aft.' },
  jibBoom:  { stage: 4, name: 'Jib-boom',
              what: 'A spar run out over the end of the bowsprit, through a round hole in the bowsprit\\'s cap. The jib\\'s '
                  + 'tack and the fore topgallant stay are made fast near its end.' },
  spritYard: { stage: 4, name: 'Spritsail yard',
              what: 'The yard slung across under the bowsprit. It sets the spritsail, and it spreads the guys that hold '
                  + 'the jib-boom sideways. It is drawn with no sail.' },
"""+src[b:]
rep("  const g = new THREE.CylinderGeometry(0.075","  const g = new THREE.CylinderGeometry(0.075") if False else None
rep('window.SHIPS_HULL = { sheerTableFn,','window.SHIPS_HULL = { spritOf, sheerTableFn,')
open(sys.argv[2],'w',encoding='utf8').write(src)
