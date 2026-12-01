import sys
src=open(sys.argv[1],encoding='utf8').read()
def rep(a,b,n=1):
    global src
    assert src.count(a)==n,(src.count(a),a[:100])
    src=src.replace(a,b)
# 1 the table's readers
rep("function mastStepOf(S, mk) {\n","""/* ── r391: A TABLE OF SPARS ──────────────────────────────────────────────────────────────────
   Steel 1794, Mastmaking p. 49, gives a rate's masts and yards one by one, each with its length and its
   diameter. `S.sparTable.masts[i]` is a mast's row: the lower mast (lengthFt, diaIn), the topmast, the
   topgallant mast, the yards by section, and the step (the cutting-down line over the rabbet of the keel,
   the keelson and the step on it, in inches). A hull with the record is drawn to it; the rules below are
   for hulls without one. The profiles are p. 16's quarters. */
function sparRowOf(S, mk) {
  const T = S && S.sparTable, i = T && S.masts ? S.masts.indexOf(mk) : -1;
  return i >= 0 && T.masts[i] ? T.masts[i] : null;
}
const FTIN = p => (p[0] * 12 + p[1]) * 0.0254;
function alongRows(rows, t) {                       // rows of [t, k], rising in t
  for (let i = 1; i < rows.length; i++) if (t <= rows[i][0]) { const [a, ka] = rows[i - 1], [b, kb] = rows[i]; return ka + (kb - ka) * Math.max(0, Math.min(1, (t - a) / Math.max(1e-6, b - a))); }
  return rows[rows.length - 1][1];
}
/* a mast section's radius by its share of the section's own span: `from` is the partners or the cap below, `head` the foot of its head */
function sparProfile(diaIn, from, head, topmast) {
  const q = k => from + (head - from) * k, r = diaIn * 0.0254 / 2, hound = topmast ? head - 0.6 * (1 - head) : head;
  const rows = [[0, 1], [from, 1], [q(0.25), 60 / 61], [q(0.5), 14 / 15], [q(0.75), 6 / 7]];
  if (topmast) { if (hound > q(0.75)) rows.push([hound, 13 / 16]); rows.push([head, 9 / 13], [1, 6 / 11]); }
  else rows.push([head, 3 / 4], [1, 5 / 8]);
  return { rows, at: t => r * alongRows(rows, t) };
}
function mastStepOf(S, mk) {
  const row = sparRowOf(S, mk);
  if (row && row.step && S.sheerTable) {             // r391: the step's height is the table's, over the rabbet
    const st = row.step;
    return hullSurface(S).deck(mk.at) + FTIN(S.sheerTable.waterlineOverRabbetFt) - (st.cuttingDownIn + st.keelsonIn + st.stepIn) * 0.0254;
  }
""")
rep("function mastLowerOf(mk, steelMain, footY, S) {\n","function mastLowerOf(mk, steelMain, footY, S) {\n  { const row = sparRowOf(S, mk); if (row) return FTIN(row.lengthFt) - mastStepOf(S, mk); }   // r391\n")
rep("function squareStackOf(mk, lower, whole) {\n","function squareStackOf(mk, lower, whole, S) {\n  { const row = sparRowOf(S, mk); if (row) return { top: FTIN(row.topmastFt), tg: FTIN(row.topgallantFt), from: 'sparTable' }; }   // r391\n")
rep("squareStackOf(mk, lower, lower + stepM);","squareStackOf(mk, lower, lower + stepM, S), SROW = sparRowOf(S, mk);")
rep("squareStackOf(fm, flower, flower + mastStepOf(S, fm)).top","squareStackOf(fm, flower, flower + mastStepOf(S, fm), S).top")
# 2 mast girths
rep("""        return { a: rr, b: rr * 0.7 };
      });
    }
    const radii""","""        if (SROW && mk.rig === 'square') {           // r391: the table's diameter and p. 16's quarters
          const pr = si2 === 0 ? sparProfile(SROW.diaIn, 0, LF.top)
                   : si2 === 1 ? sparProfile(SROW.topmastIn, lower * (1 - LF.heel) / top, UH.tm.cross, true)
                               : sparProfile(SROW.topgallantIn, top * (1 - UH.tm.heel) / tg, UH.tg.hounds, true);
          return { a: pr.at(0), b: pr.at(1), prof: pr };
        }
        return { a: rr, b: rr * 0.7 };
      });
    }
    const radii""")
rep("          const t = Math.max(0, Math.min(1, (h - y0) / segs[si]));\n          return segR","          const t = Math.max(0, Math.min(1, (h - y0) / segs[si]));\n          if (segR[si].prof) return segR[si].prof.at(t);\n          return segR")
rep("""                    segR[si].a, segR[si].b, mastMat, -rakeRad);
      m.position.x""","""                    segR[si].a, segR[si].b, mastMat, -rakeRad);
      if (segR[si].prof) {                           // r391: one ring at every station of the profile
        const R = segR[si].prof.rows.filter((r, k, A) => !k || r[0] > A[k - 1][0] + 1e-4), n = R.length - 1;
        m.geometry.dispose(); m.geometry = new THREE.CylinderGeometry(1, 1, segLen, 14, n, true);
        const a = m.geometry.attributes.position;
        for (let i = 0; i < a.count; i++) { const k = n - Math.round((a.getY(i) / segLen + 0.5) * n), j = n - k, rr = segR[si].prof.at(R[j][0]); a.setXYZ(i, a.getX(i) * rr, (R[j][0] - 0.5) * segLen, a.getZ(i) * rr); }
        m.geometry.computeVertexNormals();
        m.userData.sparRow = { mi, si };
      }
      m.position.x""")
rep("          ? { belowDeckM: stepM, wholeM: +(lower + stepM).toFixed(3), from: 'record (hull.mastStep)' }","          ? { belowDeckM: stepM, wholeM: +(lower + stepM).toFixed(3), from: SROW ? 'record (hull.sparTable)' : 'record (hull.mastStep)' }")
# the masthead fittings' radii read the pole, where it has a profile
rep("          const rT = radii[0] * (1 - 0.3 * t);       // the mast's own taper\n          const cyy","          const rT = segR[0].prof ? segR[0].prof.at(t) : radii[0] * (1 - 0.3 * t);       // the mast's own taper\n          const cyy")
rep("const topR = B * 0.20, headR = radii[0] * 0.7;\n        /* r235","const topR = B * 0.20, headR = segR[0].prof ? segR[0].prof.at(LF.top) : radii[0] * 0.7;\n        /* r235")
# 3 yards
rep("""        const yardLen = si === 0 ? courseL
""","""        const yRow = SROW ? SROW.yards[si === 0 ? 'course' : si === 1 ? 'topsail' : 'topgallant'] : null;   // r391
        const yardLen = yRow ? FTIN(yRow.ft)
                      : si === 0 ? courseL
""")
rep("""      const slingsD = S.iron ? yardLen / 50
""","""      const yRowX = SROW && !Array.isArray(mk.yards) ? SROW.yards[hoist && typeof hoist === 'object' ? (hoist.tie >= 2 ? 'topgallant' : hoist.tie === 1 ? 'topsail' : 'course') : 'course'] : null;   // r391
      const slingsD = yRowX ? yRowX.in * 0.0254 : S.iron ? yardLen / 50
""")
rep("""      const taperK = t => S.iron
""","""      const taperK = t => yRowX ? alongRows([[0, 1], [0.25, 30 / 31], [0.5, 7 / 8], [0.75, 7 / 10], [1, 3 / 7]], t)   // r391
        : S.iron
""")
# 4 the card's record
rep("(mastStepOf(S, mk) > 0 ? '; the lower stands its Steel length","(sparRowOf(S, mk) ? '; every mast is the length in hull.sparTable (r391), the lower less the ' + mastStepOf(S, mk).toFixed(2) + ' m from the deck down to its step; the heads are Steel\\'s shares (r348, r349)' : mastStepOf(S, mk) > 0 ? '; the lower stands its Steel length")
rep("                        stepM: mastStepOf(S, mk),   // r347\n","                        stepM: mastStepOf(S, mk),   // r347\n                        table: sparRowOf(S, mk) ? { wholeM: FTIN(sparRowOf(S, mk).lengthFt), topM: FTIN(sparRowOf(S, mk).topmastFt), tgM: FTIN(sparRowOf(S, mk).topgallantFt) } : null,   // r391\n")
open(sys.argv[2],'w',encoding='utf8').write(src)
sw=open(sys.argv[3],encoding='utf8').read()
a="          : H.n > 1 && H.stepM > 0 ? 'no mast height"
assert sw.count(a)==1
sw=sw.replace(a,"          : H.table ? 'the masts are the lengths in Steel\\'s table of 1794 for a 74-gun ship of 1799 tons: the main mast is ' + H.table.wholeM.toFixed(1) + ' m from heel to head, its topmast ' + H.table.topM.toFixed(1) + ' m and its topgallant mast ' + H.table.tgM.toFixed(1) + ' m. The main mast stands on its step on the keelson, ' + H.stepM.toFixed(1) + ' m under the upper deck, and each mast above overlaps the head of the one below it. The head of the main mast, from the top to the cap, is Steel\\'s 5 inches for every yard of its length, and the topmast\\'s head is 4 inches for every yard.' + swHeadReads(H.headReads)\n"+a)
open(sys.argv[4],'w',encoding='utf8').write(sw)
src=open(sys.argv[2],encoding='utf8').read()
# 5 a staysail that bends to a standing stay
rep("""      const st = ropeMesh([[new THREE.Vector3(lo[0], lo[1], 0),
                            new THREE.Vector3(hi[0], hi[1], 0)]], 0.016 + B * 0.0005, ropeMat);
""","""      /* r391: `staysailOn[k]` names the standing stay this sail is bent to with hanks (hull.standing); it needs no rope of its own */
      const onStay = mk.staysailOn && S.standing ? standingLayout(S, H, mastTops, S.standing).stays.find(q => q.mi === mi && q.name === mk.staysailOn[k]) : null;
      if (onStay) { const a = onStay.pts[0], b = onStay.pts[1], dn = onStay.rr + 0.05; hi[0] = a.x; hi[1] = a.y - dn; lo[0] = b.x; lo[1] = b.y - dn; }
      const st = onStay && FINE ? null : ropeMesh([[new THREE.Vector3(lo[0], lo[1], 0),
                            new THREE.Vector3(hi[0], hi[1], 0)]], 0.016 + B * 0.0005, ropeMat);
""")
rep("      if (ss) ss.position.z = (k - (mk.staysails - 1) / 2) * B * 0.020;\n","      if (ss && onStay) ss.userData.staysailOn = { mi, k, name: onStay.name };\n      if (ss) ss.position.z = onStay ? 0 : (k - (mk.staysails - 1) / 2) * B * 0.020;\n")
open(sys.argv[2],'w',encoding='utf8').write(src)
