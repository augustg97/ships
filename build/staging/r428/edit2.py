p='web/js/battle.js'; s=open(p).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n, (a[:70], s.count(a)); s=s.replace(a,b)
rep("const i = Math.floor((x - S.x0) / C), j = Math.floor((z - S.x0) / C);", "const i = Math.floor((x - S.x0) / C), j = Math.floor((z - S.z0) / C);")
rep("cells.unshift([S.x0 + (k % N + 0.5) * C, S.x0 + (((k / N) | 0) + 0.5) * C]);", "cells.unshift([S.x0 + (k % N + 0.5) * C, S.z0 + (((k / N) | 0) + 0.5) * C]);")
rep("v = Math.min(N - 1.001, Math.max(0, (z - S.x0) / S.cell - 0.5));", "v = Math.min(N - 1.001, Math.max(0, (z - S.z0) / S.cell - 0.5));")
rep("const u = (x - S.x0) / S.cell - 0.5, v = (z - S.x0) / S.cell - 0.5;", "const u = (x - S.x0) / S.cell - 0.5, v = (z - S.z0) / S.cell - 0.5;")
rep("if (!S || x < S.x0 || z < S.x0 || x > -S.x0 || z > -S.x0) return", "if (!S || x < S.x0 || z < S.z0 || x > S.x0 + S.N * S.cell || z > S.z0 + S.N * S.cell) return")
rep("z: S.x0 + ((k / S.N | 0) + 0.5) * S.cell };", "z: S.z0 + ((k / S.N | 0) + 0.5) * S.cell };")
rep("""  const N = STRM_N, C = STRM_CELL, x0 = -N * C / 2, to = d.cs * Math.PI / 180, sx = -Math.sin(to), sz = Math.cos(to);
  const key = [sp.id, d.lon, d.lat, to].join();""",
"""  /* ── r428: THE FIELD'S BOX STANDS ON THE CHART, NOT ON THE DAY'S POINT ─────────────────────────────────────────────────────────
     The box was centred on the day's point (d.lon, d.lat). The field is an ideal flow driven at the box's edges, so where the box's
     edges cut the coast decides part of the answer: moving Myeongnyang's point 230 m along the Korean line in r428 re-solved the
     water on a shifted box and turned the stream at ship 0's berth 17 degrees and slowed it at ship 12's by 0.58 kn, with the
     ships, the neck's rate and the coast all unchanged. A battle with a field names where its box stands (`streamBox`, lon/lat
     of the centre); the box is laid there, in the day's local metres, and every day of the battle solves the same cells. A
     battle without it keeps the day's point. */
  const N = STRM_N, C = STRM_CELL, to = d.cs * Math.PI / 180, sx = -Math.sin(to), sz = Math.cos(to);
  const SB = sp.streamBox, Rb = 6371000.0;
  const bx = SB ? -(SB.lon - d.lon) * Math.PI / 180 * Rb * Math.cos(SB.lat * Math.PI / 180) : 0, bz = SB ? (SB.lat - d.lat) * Math.PI / 180 * Rb : 0;
  const x0 = bx - N * C / 2, z0 = bz - N * C / 2;
  const key = [sp.id, d.lon, d.lat, to, bx, bz].join();""")
rep("const x = x0 + (i + 0.5) * C, z = x0 + (j + 0.5) * C, lat = latA + z / R;", "const x = x0 + (i + 0.5) * C, z = z0 + (j + 0.5) * C, lat = latA + z / R;")
rep("S = { F, Dx, Dz, wet, N, x0, cell: C, it, resid: big };", "S = { F, Dx, Dz, wet, N, x0, z0, cell: C, it, resid: big };")
rep("U.uStreamB.value.set(x0, x0, N * C, BT.curMs);", "U.uStreamB.value.set(x0, z0, N * C, BT.curMs);")
assert "S.x0" in s and s.count("(z - S.x0)")==0
open(p,'w').write(s); print('ok')
