p='Research/audit-hulls.js'; s=open(p).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n, (a[:60], s.count(a)); s=s.replace(a,b)
rep("""            for (const p of pr) {
              const el = SHIPS_BT.btShoreElev(p.lon, p.lat);""",
"""            /* r428: the witnesses testify to the RASTER, so they are read at mean level (BT.tide 0). Until r428 they were read at the
               tide of whatever day the Action had open: at Gravelines on 8 Aug 09:00 (-1.07 m) the sea below Cap Blanc-Nez is r413's
               drying foreshore and read 0.3 m, a fault in no patch. Each campaign day's anchor is read at that day's own tide. */
            const elevAt = (lon, lat, h) => { const T = SHIPS_BT.BT, t0 = T.tide; T.tide = h || 0;
              try { return SHIPS_BT.btShoreElev(lon, lat); } finally { T.tide = t0; } };
            const dayTide = d => (d.tide && isFinite(d.tide.h) ? d.tide.h : 0);
            for (const p of pr) {
              const el = elevAt(p.lon, p.lat, 0);""")
rep("""            (b.campaign || []).forEach((d, i) => {
              const el = SHIPS_BT.btShoreElev(d.lon, d.lat);""",
"""            (b.campaign || []).forEach((d, i) => {
              const el = elevAt(d.lon, d.lat, dayTide(d));""")
rep("""        for (const d of b.campaign) { const e = SHIPS_BT.btShoreElev(d.lon, d.lat); if (e > 0)""",
"""        for (const d of b.campaign) { const T = SHIPS_BT.BT, t0 = T.tide; T.tide = d.tide && isFinite(d.tide.h) ? d.tide.h : 0;   // r428: each day at its own tide
          let e; try { e = SHIPS_BT.btShoreElev(d.lon, d.lat); } finally { T.tide = t0; } if (e > 0)""")
rep("""                b.fleets.forEach((F, side) => {
                  if (!F.form || F.form.shape !== 'ranks' || (F.form.back || 0) < 0) return;
                  const ox = side ? B.sep.x : 0, oz = side ? B.sep.z : 0, hf = h + (F.face || 0) * Math.PI / 180;
                  B.ships.forEach((s, i) => { if (s.side !== side) return;""",
"""                /* r428: a ship belongs to the fleet block that built her (s.fl), and stands about her SIDE's origin. Until r428 the rule
                   took the block's index for both, so Lepanto's galleasses (block 2, side 0, back -950: a station ahead of the line by
                   the record) were read as rows of the League's line (block 0) and convicted 826-950 m ahead of its bows. */
                b.fleets.forEach((F, fi) => {
                  if (!F.form || F.form.shape !== 'ranks' || (F.form.back || 0) < 0) return;
                  const side = F.side !== undefined ? F.side : fi;
                  const ox = side ? B.sep.x : 0, oz = side ? B.sep.z : 0, hf = h + (F.face || 0) * Math.PI / 180;
                  B.ships.forEach((s, i) => { if ((s.fl !== undefined ? s.fl : s.side) !== fi) return;""")
open(p,'w').write(s); print('ok')
