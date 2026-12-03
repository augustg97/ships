import re
p='/Users/augustgweon/Ships/web/js/battle.js'; s=open(p).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n, (a, s.count(a)); s=s.replace(a,b)
rep("curMs: 0, curTo: 0, anc: [], way: 0,", "curMs: 0, curTo: 0, anc: [], moor: [], way: 0,")
rep("  BT.anc = Array.isArray(d.anc) ? d.anc : [];\n",
    "  BT.anc = Array.isArray(d.anc) ? d.anc : [];\n  BT.moor = Array.isArray(d.moor) ? d.moor : [];   // r440: the sides the record has riding to two anchors\n")
old_anchor = """function btAnchorOf(s, x, z, d) {
  const fx = -Math.sin(d), fz = Math.cos(d), dep = Math.max(.5, -btElevLocal(x + fx * s.loa / 2, z + fz * s.loa / 2)), L = btScope() * dep;
  const r = Math.sqrt(L * L - dep * dep) + s.loa / 2;            // her centre from her anchor
  return [x + fx * r, z + fz * r, r, L];
}"""
new_anchor = """/* ── r440: A SHIP MOORED ON TWO ANCHORS SWINGS ROUND HER HAWSE ───────────────────────────────────────────────────────────────
   On Sunday 7 August, "the wind freshened, the current also running strongly, and each of our ships put out two anchors" (Calendar
   of State Papers, Spain, vol. 4). Falconer (1769, MOORING): "wherever a tide ebbs and flows, it is usual to carry one anchor out
   towards the flood, and another towards the ebb, particularly where there is little room to range about". Moored so, she lies with
   her hawse between the two anchors, each cable veered to the scope, and when the tide turns she rides to the other cable: she
   swings round her hawse, in a circle her own length across, where on one anchor she swings round the anchor at the length of
   her cable. A day lists the sides moored so (`moor`); the anchor this returns is then her hawse, and the fifth number is the run
   of each cable along the bottom, one ahead of her hawse up the stream and one astern of it down the stream. The record does not
   say how the Armada laid its second anchor (battles.json, anchoring.moorContested). BT.moorOld swings her round one. */
function btMoored(s) { return !BT.moorOld && BT.moor.indexOf(s.side) >= 0; }
function btAnchorOf(s, x, z, d) {
  const fx = -Math.sin(d), fz = Math.cos(d), dep = Math.max(.5, -btElevLocal(x + fx * s.loa / 2, z + fz * s.loa / 2)), L = btScope() * dep;
  const run = Math.sqrt(L * L - dep * dep), r = btMoored(s) ? 0 : run;
  return [x + fx * (r + s.loa / 2), z + fz * (r + s.loa / 2), r + s.loa / 2, L, r ? 0 : run];   // her centre from her anchor (or hawse)
}"""
rep(old_anchor, new_anchor)
old_oc = """function btOverCable(a, ah, A, b, bh) {
  const fx = -Math.sin(ah), fz = Math.cos(ah), hx = a.tx + fx * a.loa / 2, hz = a.tz + fz * a.loa / 2, L = Math.hypot(A[0] - hx, A[1] - hz);
  let w = 0;
  for (const u of [-.5, -.25, 0, .25, .5]) { const qx = b.tx - Math.sin(bh) * u * b.loa, qz = b.tz + Math.cos(bh) * u * b.loa;
    const t = Math.max(0, Math.min(L, (qx - hx) * fx + (qz - hz) * fz));"""
new_oc = """function btOverCable(a, ah, A, b, bh) {
  const fx = -Math.sin(ah), fz = Math.cos(ah), hx = a.tx + fx * a.loa / 2, hz = a.tz + fz * a.loa / 2, m = A[4] || 0, L = m || Math.hypot(A[0] - hx, A[1] - hz);
  let w = 0;      // r440: moored, her cables run both ways from her hawse, `m` each
  for (const u of [-.5, -.25, 0, .25, .5]) { const qx = b.tx - Math.sin(bh) * u * b.loa, qz = b.tz + Math.cos(bh) * u * b.loa;
    const t = Math.max(-m, Math.min(L, (qx - hx) * fx + (qz - hz) * fz));"""
rep(old_oc, new_oc)
rep("window.SHIPS_BT = { btAfloat, btSwing,", "window.SHIPS_BT = { btAfloat, btSwing, btMoored,")
open(p,'w').write(s); print('ok')
