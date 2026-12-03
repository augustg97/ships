p='/Users/augustgweon/Ships/web/js/battle.js'; s=open(p).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n, (a, s.count(a)); s=s.replace(a,b)
rep("""   has the room is not moved. BT.roomOld keeps the drawn spacing. */
function btSwingRoom() {
  const out = {}, h = BT.fleetHd * Math.PI / 180;
  if (BT.roomOld) return out;
  [0, 1].forEach(side => {
    const S = BT.ships.filter(s => s.side === side && btAnchored(s) && !(BT.file && BT.file.side === side && s.ranks));
    const ox = side === 0 ? 0 : BT.sep.x, oz = side === 0 ? 0 : BT.sep.z;
    for (let k = 1; k <= 4; k += .05) {
      const P = S.map(s => { const hf = s.ranks ? h + s.face : h, x = ox - k * (s.sx * Math.cos(hf) + s.sz * Math.sin(hf)), z = oz + k * (s.sz * Math.cos(hf) - s.sx * Math.sin(hf)),
        d = btRides(btStreamHere(x, z)), q = { tx: x, tz: z, loa: s.loa, beam: s.beam, room: s.room, side }; return [q, d, btAnchorOf(q, x, z, d)]; });
      let ok = true;
      for (let i = 0; i < P.length && ok; i++) for (let j = i + 1; j < P.length && ok; j++) ok = btSwingFoul(P[i][0], P[i][1], P[i][2], P[j][0], P[j][1], P[j][2]) <= 0;
      if (ok) { if (k > 1) out[side] = k; break; }
    }
  });
  return BT.room = out;                    // read by the audit (A-SWING)
}""", """   has the room is not moved, and neither is a front fitted to the shore's water (btFleetFits), whose spacing the water sets: at
   Myeongnyang the Korean line's 50 m stations swing clear. The factor is found to 5 per cent by halving, between the first step
   of half that clears and the one before it. BT.roomOld keeps the drawn spacing. */
function btSwingRoom(fit) {
  const out = BT.room = {}, h = BT.fleetHd * Math.PI / 180;
  if (BT.roomOld) return out;
  [0, 1].forEach(side => {
    const S = BT.ships.filter(s => s.side === side && btAnchored(s));
    if (!S.length || S.some(s => fit[s.fl] || (BT.file && BT.file.side === side && s.ranks))) return;
    const ox = side === 0 ? 0 : BT.sep.x, oz = side === 0 ? 0 : BT.sep.z;
    const fouls = k => { const P = S.map(s => { const hf = s.ranks ? h + s.face : h, x = ox - k * (s.sx * Math.cos(hf) + s.sz * Math.sin(hf)), z = oz + k * (s.sz * Math.cos(hf) - s.sx * Math.sin(hf)),
        d = btRides(btStreamHere(x, z)), q = { tx: x, tz: z, loa: s.loa, beam: s.beam, room: s.room, side }; return [q, d, btAnchorOf(q, x, z, d)]; });
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) if (btSwingFoul(P[i][0], P[i][1], P[i][2], P[j][0], P[j][1], P[j][2]) > 0) return true;
      return false; };
    if (!fouls(1)) return;
    let hi = 1; while (hi < 4 && fouls(hi += .5));
    let lo = hi - .5; while (hi - lo > .05) { const m = (lo + hi) / 2; if (fouls(m)) lo = m; else hi = m; }
    out[side] = hi;
  });
  return out;                              // BT.room, read by the audit (A-SWING)
}""")
rep("""  btSwingRoom();
  const fits = btFleetFits();""", """  BT.room = {};
  const fit0 = btFleetFits(), fits = Object.keys(btSwingRoom(fit0)).length ? btFleetFits() : fit0;   // r440: at the room the swing needs""")
open(p,'w').write(s); print('ok')
