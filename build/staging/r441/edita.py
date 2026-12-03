p = '/Users/augustgweon/Ships/Research/audit-hulls.js'
s = open(p).read()
old = """                  const got = Math.hypot(tx - x0, tz - z0);
                  let dmin = null;
                  for (let r = 1; r < got - 3 && dmin === null; r += 1) { const n = Math.max(64, Math.ceil(2 * Math.PI * r));
                    for (let k = 0; k < n; k++) { const a = k * 2 * Math.PI / n; if (ok(x0 + Math.sin(a) * r, z0 + Math.cos(a) * r)) { dmin = r; break; } } }"""
new = """                  const got = Math.hypot(tx - x0, tz - z0);
                  /* r441: a berth counts when the water round it is clear too, at 8 points 1.5 m off. On Myeongnyang toward noon the
                     audit found ship 2 a berth 2 m from her taken one, on 2 of 64 bearings: a sliver 0.4 m wide between ship 1's cable
                     and the ground, clear of the ground in her swing by 4 cm, with nothing clear again until 7 m out. A ship at anchor
                     ranges more than that about her berth, and btPlace, whose candidates stand 2 m apart, cannot be required to find
                     it: any clear disc 1.42 m in radius holds one of them. The sliver is the audit's false conviction, not btPlace's. */
                  const roomy = (x, z) => { if (!ok(x, z)) return false;
                    for (let j = 0; j < 8; j++) if (!ok(x + 1.5 * Math.sin(j * Math.PI / 4), z + 1.5 * Math.cos(j * Math.PI / 4))) return false; return true; };
                  let dmin = null;
                  for (let r = 1; r < got - 3 && dmin === null; r += 1) { const n = Math.max(64, Math.ceil(2 * Math.PI * r));
                    for (let k = 0; k < n; k++) { const a = k * 2 * Math.PI / n; if (roomy(x0 + Math.sin(a) * r, z0 + Math.cos(a) * r)) { dmin = r; break; } } }"""
assert s.count(old) == 1
s = s.replace(old, new)
old2 = "move must be no longer than that plus 3 m (btPlace tries rings 2 m apart)."
assert s.count(old2) == 1
s = s.replace(old2, "move must be no longer than that plus 3 m (btPlace tries rings 2 m apart). Since r441 the berth must be clear 1.5 m round.")
open(p, 'w').write(s)
print('ok')
