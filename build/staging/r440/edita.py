p='/Users/augustgweon/Ships/Research/audit-hulls.js'; s=open(p).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n, (a, s.count(a)); s=s.replace(a,b)
rep("""                 other anchored ships' hulls (btFoul's overlap at every heading of the swing) and lie off their cables. */""",
"""                 other anchored ships' hulls (btFoul's overlap at every heading of the swing) and lie off their cables.
                 r440: a side the day lists as moored on two anchors (day.moor) swings round her hawse, at her stem, with a cable run
                 ahead of it and one astern along the stream, each the scope's run. And every pair of anchored ships of one side is
                 tested, kept stations included: at Calais the drawn formation put neighbours 19-35 m apart, and 15-17 Armada pairs and
                 4 English pairs would have fouled at the turn of the tide. */""")
rep("""                const X = SHIPS_BT, bad = [], K = (b.anchoring && b.anchoring.scope) || 5, A = [];""",
"""                const X = SHIPS_BT, bad = [], K = (b.anchoring && b.anchoring.scope) || 5, A = [], moor = b.campaign[B.day].moor || [];""")
rep("""                  const r = Math.sqrt(Math.max(0, K * K * dep * dep - dep * dep)) + s.loa / 2, ax = s.tx + fx * r, az = s.tz + fz * r;
                  A.push({ s, i, ax, az, r });""",
"""                  const run = Math.sqrt(Math.max(0, K * K * dep * dep - dep * dep)), m = moor.indexOf(s.side) >= 0 ? run : 0;
                  const r = (m ? 0 : run) + s.loa / 2, ax = s.tx + fx * r, az = s.tz + fz * r;
                  A.push({ s, i, ax, az, r, m });""")
rep("""                  if (top > 0.1) bad.push(`ship ${i}: keel ${top.toFixed(2)} m into the ground swung ${at} degrees round her anchor (${r.toFixed(0)} m off)`);""",
"""                  if (top > 0.1) bad.push(`ship ${i}: keel ${top.toFixed(2)} m into the ground swung ${at} degrees round her ${m ? 'hawse' : 'anchor'} (${r.toFixed(0)} m off)`);""")
rep("""                  if (!a.s.shore && !c.s.shore) continue;
                  if (Math.hypot(a.ax - c.ax, a.az - c.az) > a.r + c.r + (a.s.loa + c.s.loa) / 2) continue;""",
"""                  if (a.s.side !== c.s.side) continue;
                  if (Math.hypot(a.ax - c.ax, a.az - c.az) > a.r + c.r + a.m + c.m + (a.s.loa + c.s.loa) / 2) continue;""")
rep("""                  for (const [x, y] of [[a, c], [c, a]]) { const ov = X.btOverCable(x.s, x.s.lh, [x.ax, x.az], y.s, y.s.lh);""",
"""                  for (const [x, y] of [[a, c], [c, a]]) { const ov = X.btOverCable(x.s, x.s.lh, [x.ax, x.az, x.r, 0, x.m], y.s, y.s.lh);""")
open(p,'w').write(s); print('ok')
