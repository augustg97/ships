import sys
src=open(sys.argv[1],encoding='utf8').read()
def rep(a,b,n=1):
    global src
    assert src.count(a)==n,(src.count(a),a[:100])
    src=src.replace(a,b)
# 1 the yard's taper
rep("""      const taperK = t => yRowX ? alongRows([[0, 1], [0.25, 30 / 31], [0.5, 7 / 8], [0.75, 7 / 10], [1, 3 / 7]], t)   // r391
        : S.iron
          ? (t < 0.5 ? 1.0 : 1.0 - ((t - 0.5) / 0.5) * 0.5)
          : (t < 0.25 ? 1.0 - 0.144 * (t / 0.25)
           : t < 0.75 ? 0.856 - 0.256 * ((t - 0.25) / 0.5)
                      : 0.600 - 0.200 * ((t - 0.75) / 0.25));""",
"""      /* r393: every wooden yard has Steel's quarters (Mastmaking p. 46), the 74's since r391. Until r393 the others
         were drawn 0.856, 0.728, 0.600 and 0.400 at the quarters, under a note that gave 0.964, 0.900, 0.700, 0.400. */
      const taperK = t => S.iron && !yRowX
        ? (t < 0.5 ? 1.0 : 1.0 - ((t - 0.5) / 0.5) * 0.5)
        : alongRows(YARD_QUARTERS, t);""")
rep("function alongRows(rows, t) {","const YARD_QUARTERS = [[0, 1], [0.25, 30 / 31], [0.5, 7 / 8], [0.75, 7 / 10], [1, 3 / 7]];   // Steel 1794, Mastmaking p. 46: a yard's diameter at each quarter of its arm, of its slings\nfunction alongRows(rows, t) {")
rep("         table agrees (yards in general: 30/31, 7/8, 7/10, 3/7 at the arm).","         table (yards in general: 30/31, 7/8, 7/10, 3/7 at the arm) is the one drawn (r393).")
# 2 the fans
rep("function makeTriSail(A, B, C, group, belly, leechPull, footSpar) {",
"""/* ── THE CREASES AT A CORNER (round 393) ─────────────────────────────────────────────
   A sail is pulled at its corners, and the cloth creases along the pull: the folds run straight out of the corner,
   widen with the distance from it and die in the body of the sail. Until r393 the folds were one plane wave over the
   whole cloth, and lines of equal phase of a plane wave are parallel and point at no corner, so a gaff sail, a settee
   and a lateen wore stripes from edge to edge, up to 1.4 per cent of the chord deep (0.28 m on a 20 m foot).
   `cornerFan` is a wave in the ANGLE about the corner, CREASES half waves between its two edges and none on them. Its
   height is zero at the corner, greatest a fifth of the shorter edge out, and there 1/CREASE_STEEP of its own
   wavelength. The count and the steepness are class figures. */
const CREASES = 5, CREASE_STEEP = 36;
function cornerFan(P, C, E1, E2) {
  const a = [E1[0] - C[0], E1[1] - C[1]], b = [E2[0] - C[0], E2[1] - C[1]], r = [P[0] - C[0], P[1] - C[1]];
  const d = Math.hypot(r[0], r[1]), s = 0.2 * Math.min(Math.hypot(a[0], a[1]), Math.hypot(b[0], b[1]));
  if (d < 1e-6 || s < 1e-6) return 0;
  const ang = (p, q) => Math.atan2(p[0] * q[1] - p[1] * q[0], p[0] * q[0] + p[1] * q[1]);
  const whole = ang(a, b), f = Math.min(1, Math.max(0, ang(a, r) / whole)), q = d / s;
  return Math.sin(Math.PI * CREASES * f) * q * q * Math.exp(2 * (1 - q)) * (2 * Math.abs(whole) * s / CREASES) / CREASE_STEEP;
}

function makeTriSail(A, B, C, group, belly, leechPull, footSpar) {""")
rep("""      const dA = t, dB = Math.hypot(sA, 1 - t), dC = Math.hypot(1 - sA, 1 - t);
      const corner = Math.exp(-dA * 3.0) + Math.exp(-dB * 3.4) + Math.exp(-dC * 3.4);
      z += Math.sin((sA * 7.0 + t * 11.0) * Math.PI) * corner * head * 0.016 * slack;
      /* the luff is laced to the yard at intervals, so it scallops between the lacings */
      z += Math.sin(t * Math.PI * 9.0) * Math.exp(-sA * 14.0) * head * 0.011 * slack;
      /* a loose foot does the same between tack and clew */
      z += Math.sin(t * Math.PI * 5.0) * Math.exp(-(1 - sA) * 10.0) * head * 0.009 * slack;
      /* and cloth is never taut everywhere at once */
      z += Math.sin(sA * 9.0 + t * 6.0) * span * Math.pow(t, 1.5) * head * 0.011 * slack;""",
"""      z += (cornerFan(P, A, B, C) + cornerFan(P, B, C, A) + cornerFan(P, C, A, B)) * slack;
      /* and cloth is never taut everywhere at once */
      z += Math.sin(sA * 5.0 + t * 4.0) * span * Math.pow(t, 1.5) * head * 0.005 * slack;""")
rep("""      /* uv.x = sA so the panel seams run from the yard down to the foot, which is how a
         lateen is cut; uv.y = t puts the shader's weathering gradient on the LEECH, the
         edge that flogs, is handled at every reef, and is genuinely the dirtiest. */
      uvs.push(sA, t);""",
"""      /* r393: the cloths of a triangular sail run parallel to its leech (Steel 1794, Sail-making pp. 107 to 116, every jib and
         staysail), and t is the distance from the tack toward it. The seams were lines of equal sA until r393, and those
         all meet at the tack, so every jib and lateen was seamed like a fan. A crab claw keeps them: it is sewn of strips
         of matting and no source read here says which way they run. uv.y runs from the spar to the foot. */
      if (footSpar) uvs.push(sA, t); else uvs.push(t, sA);""")
rep("""    uniforms: { uPanels: { value: Math.max(4, Math.round(head / 0.61)) },""",
"""    uniforms: { uPanels: { value: Math.max(4, Math.round((footSpar ? head : distToLine(A, B, C)) / 0.61)) },   // r393: cloths are counted across, tack to leech""")
rep("""      const dA = Math.hypot(su, sv),         dB = Math.hypot(su, 1 - sv),
            dC = Math.hypot(1 - su, 1 - sv), dD = Math.hypot(1 - su, sv);
      const corner = Math.exp(-dA * 3.0) + Math.exp(-dB * 3.4) +
                     Math.exp(-dC * 3.4) + Math.exp(-dD * 3.0);
      z += Math.sin((su * 7.0 + sv * 11.0) * Math.PI) * corner * chord * 0.014 * slack;
      /* the luff rides on mast hoops, the head and foot are laced — all scallop between
         their fastenings */
      z += Math.sin(sv * Math.PI * 9.0) * Math.exp(-su * 14.0) * chord * 0.010 * slack;
      z += Math.sin(su * Math.PI * 7.0) * Math.exp(-(1 - sv) * 12.0) * chord * 0.008 * slack;
      z += Math.sin(su * Math.PI * 5.0) * Math.exp(-sv * 10.0) * chord * 0.008 * slack;
      /* and cloth is never taut everywhere at once */
      z += Math.sin(su * 9.0 + sv * 6.0) * draft * vert * chord * 0.010 * slack;""",
"""      z += (cornerFan(P, A, B, D) + cornerFan(P, B, C, A) + cornerFan(P, C, D, B) + cornerFan(P, D, A, C)) * slack;
      /* and cloth is never taut everywhere at once */
      z += Math.sin(su * 5.0 + sv * 4.0) * draft * vert * chord * 0.005 * slack;""")
rep("""      /* seams parallel to the leech; the weathering gradient lands ON the leech, the edge
         that flogs and is handled at every reef */
      uvs.push(su, su);""",
"""      /* seams parallel to the leech, and the stains and the weave run down the cloth as well as across it. Until r393 both
         coordinates were su, so the shader's noise had one dimension and every four-cornered sail was grained like wood. */
      uvs.push(su, 1 - sv);""")
rep("""    const cx = Math.min(u, 1 - u) * 2.0;
    const cy = v;
    const corner = Math.exp(-cx * 3.4) * Math.exp(-Math.abs(cy - 1.0) * 2.2)
                 + Math.exp(-cx * 3.4) * Math.exp(-cy * 3.0);
    const crease = Math.sin((u * 9.0 + v * 5.0) * Math.PI) * corner * width * 0.016;
    const roband = Math.sin(u * Math.PI * (NW / 3)) * Math.exp(-v * 14.0) * width * 0.008;
    const slack = Math.sin(u * Math.PI * 5.0 + v * 7.0) * Math.pow(v, 2.0) * width * 0.010;
    z += crease + roband + slack;""",
"""    /* r393: fans out of the four corners (cornerFan). The head is laced to its yard every half metre and lies straight
       along it; the bights between the robands are too small for this grid, and the ones it drew were two metres long. */
    const p = [xw, y], hw = width / 2, K = [[-hw, 0], [hw, 0], [hw, -height], [-hw, -height]];
    const crease = cornerFan(p, K[0], K[1], K[3]) + cornerFan(p, K[1], K[2], K[0]) + cornerFan(p, K[2], K[3], K[1]) + cornerFan(p, K[3], K[0], K[2]);
    const slack = Math.sin(u * Math.PI * 2.0 + v * 4.0) * arch * Math.pow(v, 2.0) * width * 0.005;
    z += crease + slack;""")
rep("""       top edge that says "tied on" rather than "welded to". */""","""       top edge that says "tied on" rather than "welded to". (r393: those bights are half a metre long, finer
       than the grid, and are not drawn.) */""")
# 3 the leech and the head
rep("""    let z = Math.max(0, chord) * depth;
""","""    let z = Math.max(0, chord) * depth + leechBow(u, v, width);
""")
rep("""    z += crease + slack;""","""    z = heldBySpar(z + crease + slack, height * v * SQ_HEAD);   // r393: the head lies along its yard""")
rep("""            const zb = Math.max(0, chord) * depth + proud""","""            const zb = heldBySpar(Math.max(0, chord) * depth + leechBow(uu, v, width), height * v * SQ_HEAD) + proud""")
rep("""const CREASES = 5,""","""/* A square sail's leech is held at the yardarm and at the clew and is free between them, so the wind carries it
   forward there. Until r393 it lay in the plane of the yard. Class: 2.2 per cent of the sail's width at mid leech.
   Its head is laced along the yard: until r393 the belly was a third of its depth at the head row, so a topsail's
   head stood five per cent of its width before the yard. heldBySpar now carries the head, as it does a lateen's,
   and the cloth leaves the yard at up to 24 degrees (SQ_HEAD, class). */
const SQ_HEAD = 0.78;
function leechBow(u, v, width) { return width * 0.022 * Math.sin(Math.PI * v) * (1 - Math.sin(Math.PI * u)); }
const CREASES = 5,""")
open(sys.argv[2],'w',encoding='utf8').write(src)
