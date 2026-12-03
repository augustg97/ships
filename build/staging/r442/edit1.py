import sys
p = '/Users/augustgweon/Ships/web/js/battle.js'; S = open(p).read()
def rep(old, new):
    global S
    assert S.count(old) == 1, old[:80]; S = S.replace(old, new)
rep('''function btHullTop(s, x, z, d) {
  const a = -Math.sin(d), c = Math.cos(d); let t = -1e9;
  for (const u of [-.5, -.25, 0, .25, .5]) for (const v of [-.5, 0, .5]) t = Math.max(t, btElevLocal(x + (a * u * s.loa + c * v * s.beam), z + (c * u * s.loa - a * v * s.beam)));
  if (s.ends && !BT.footOld) for (const u of s.ends) t = Math.max(t, btElevLocal(x + a * u, z + c * u));
  return t;
}''', '''/* r442: A LINE IS READ AT THE METRE. The hull's sides and centreline and each blade line were read at five stations, a quarter of the
   line apart: 6.4 m along a sekibune's oar bank, 12 m along a carrack's side. The ground under them is bilinear over the patch's 20 m
   cells and peaks where a line crosses a cell edge, so a ridge could stand between two stations. At Myeongnyang from mid-morning on
   26 October Japanese ship 20's port blades lay 0.66 m under the water at every station and 0.13 m ABOVE it 2.3 m abaft her centre.
   btLineTop reads a line at n + 1 stations; the fine read takes n = 4 * ceil(length / 4), under a metre apart, and the five old stations
   are among them, so a berth the old read refuses the new one refuses too. btAfloat and btAground read the five first and the rest only
   for a berth that passes them. BT.lineOld restores the five. */
function btLineTop(x, z, d, u0, u1, vs, n) {
  const a = -Math.sin(d), c = Math.cos(d); let t = -1e9;
  for (let k = 0; k <= n; k++) { const u = u0 + (u1 - u0) * k / n;
    for (const v of vs) t = Math.max(t, btElevLocal(x + (a * u + c * v), z + (c * u - a * v))); }
  return t;
}
const btFine = L => BT.lineOld ? 4 : 4 * Math.ceil(L / 4);
function btHullTop(s, x, z, d, n) {
  const a = -Math.sin(d), c = Math.cos(d); let t = btLineTop(x, z, d, -s.loa / 2, s.loa / 2, [-s.beam / 2, 0, s.beam / 2], n || btFine(s.loa));
  if (s.ends && !BT.footOld) for (const u of s.ends) t = Math.max(t, btElevLocal(x + a * u, z + c * u));
  return t;
}''')
rep('''function btOarTop(s, x, z, d) {
  if (!s.oarU || BT.footOld) return -1e9;
  const a = -Math.sin(d), c = Math.cos(d); let t = -1e9;
  for (let k = 0; k <= 4; k++) { const u = s.oarU[0] + (s.oarU[1] - s.oarU[0]) * k / 4;
    for (const v of [-.5, .5]) t = Math.max(t, btElevLocal(x + (a * u + c * v * s.room), z + (c * u - a * v * s.room))); }
  return t;
}''', '''function btOarTop(s, x, z, d, n) {
  return !s.oarU || BT.footOld ? -1e9 : btLineTop(x, z, d, s.oarU[0], s.oarU[1], [-s.room / 2, s.room / 2], n || btFine(s.oarU[1] - s.oarU[0]));
}''')
rep('''function btAground(s, x, z, d) { return Math.max(btKeelTop(s, x, z, d), btHullTop(s, x, z, d) + .5, btOarTop(s, x, z, d) + .5); }
function btTop(s, x, z, d) { return Math.max(btHullTop(s, x, z, d), btOarTop(s, x, z, d)); }''',
'''function btAground(s, x, z, d) {
  const t = Math.max(btKeelTop(s, x, z, d), btHullTop(s, x, z, d, 4) + .5, btOarTop(s, x, z, d, 4) + .5);
  return t > 0 ? t : Math.max(t, btHullTop(s, x, z, d) + .5, btOarTop(s, x, z, d) + .5);
}''')
rep('''  return btHullTop(s, x, z, d) <= -.5 && btOarTop(s, x, z, d) <= -.5 && btKeelTop(s, x, z, d) <= 0;''',
'''  return btHullTop(s, x, z, d, 4) <= -.5 && btOarTop(s, x, z, d, 4) <= -.5 && btKeelTop(s, x, z, d) <= 0 && btHullTop(s, x, z, d) <= -.5 && btOarTop(s, x, z, d) <= -.5;''')
open(p, 'w').write(S); print('ok')
