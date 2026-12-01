import sys
src,dst=sys.argv[1:3]
s=open(src,encoding='utf8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:80])
    s=s.replace(a,b)
rep("function surfacePoint(S, H, u, v) {\n", open('/Users/augustgweon/Ships/build/staging/r388/scripts/bodies.js').read()+"function surfacePoint(S, H, u, v) {\n")
rep("""  if (H.straightPost && u > 1 - S.run && fb > 0) rakeF = z / fb;
""","""  if (H.straightPost && u > 1 - S.run && fb > 0) rakeF = z / fb;
  /* r388: the half-breadth is the table of bodies'; the skin still closes on the keel at v 0 and on the stem's siding at u 0 */
  const BT = bodyTable(S);
  if (BT) { const w = 1 - Math.min(1, v / 0.005);
    y = Math.hypot(BT.half(Math.max(0, Math.min(1, u)), z) * (1 - w * w), v > 0 ? 0.4 * 0.055 * S.beam / 2 * Math.max(0, 1 - u / 0.05) : 0); }
""")
rep("""  return us;
}


/* ── THE BACKBONE AND THE RIBS""","""  /* r388: the bow of a table of bodies closes on the stem within its foremost timber's station */
  if (S.bodies) { const X = bodyTable(S).foreU; for (const t of [0.02, 0.06, 0.14, 0.4, 0.75]) us.push(t * X); us.sort((a, b) => a - b); }
  return us;
}


/* ── THE BACKBONE AND THE RIBS""")
import sys as _s; _s.path.insert(0,'/Users/augustgweon/Ships/build/staging/r388/scripts')
import r388_edit2; r388_edit2.apply(s,rep)
open(dst,'w',encoding='utf8').write(s)
