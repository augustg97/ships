p = '/Users/augustgweon/Ships/web/js/battle.js'
s = open(p).read()
old = """/* r439: two ships at anchor in one stream swing together,"""
new = """/* ── r441: A BERTH IS REFUSED ON ITS CHEAPEST READ FIRST ─────────────────────────────────────────────────────────────────────
   btPlace asks of a berth only whether her swing is clear, and most berths it tries near a point fail somewhere in it. btSwing reads
   about forty points of keel, hull and oars on each heading before it turns to the next, so a berth that fails at 105 degrees cost
   seven headings in full: at Myeongnyang on 26 October a day change took 280 ms. btSwingClear reads first, on every heading, the one
   keel point btKeelTop reads nearest her centre; the ground above it there puts her on the ground in btAground too, so the answer is
   btSwing's to the sign, and the full test runs only for a berth that passes. The audit keeps btSwing. */
function btSwingClear(s, x, z, d) {
  if (s.sole && !BT.soleOld) {
    if (s.soleK === undefined) { let b = s.sole.length - 1;
      for (let i = 0; i < s.sole.length; i += 2) if (Math.abs(s.sole[i][0]) < Math.abs(s.sole[b][0])) b = i; s.soleK = b; }
    const [u, hh] = s.sole[s.soleK], [ax, az, r] = btAnchorOf(s, x, z, d);
    for (let k = 1; k < 24; k++) { const h = d + k * Math.PI / 12, cx = ax + Math.sin(h) * r, cz = az - Math.cos(h) * r;
      if (btElevLocal(cx - Math.sin(h) * u, cz + Math.cos(h) * u) + hh > 0) return false; }
  }
  return btSwing(s, x, z, d) <= 0;
}
/* r439: two ships at anchor in one stream swing together,"""
assert s.count(old) == 1; s = s.replace(old, new)
old = "const berth = (x, z, L) => btAfloat(s, x, z, L) && (!anc || BT.swingOld || btSwing(s, x, z, L) <= 0);"
assert s.count(old) == 1
s = s.replace(old, "const berth = (x, z, L) => btAfloat(s, x, z, L) && (!anc || BT.swingOld || (BT.clearOld ? btSwing(s, x, z, L) <= 0 : btSwingClear(s, x, z, L)));")
open(p, 'w').write(s); print('ok')
