p='/Users/augustgweon/Ships/web/js/battle.js'; s=open(p).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n, (a, s.count(a)); s=s.replace(a,b)
# 1. the room factor, computed before the fits
rep("""function btFleetFits() {
  const out = {};""", """/* ── r440: A FLEET AT ANCHOR STANDS FAR ENOUGH APART TO SWING ──────────────────────────────────────────────────────────────────
   Ships at anchor in one stream swing together when the tide turns, and two ships whose hawses lie closer than about a ship's
   length foul each other half way round, whether each rides to one anchor or is moored on two. The formation is drawn for a fleet
   under way: at Calais the Armada's neighbours stood 25-35 m apart, and its ships are 19-47 m long, so 15 pairs on 6 August and 16
   on 7 August would have run into each other at the turn of the tide (20:46 on the 6th, about 21:30 on the 7th), and 4 English
   pairs each night. The record has the Armada "in close order" at the fireships and records no fouling at anchor. A fleet at
   anchor now opens its stations from its origin by the least factor, in steps of 5 per cent, at which no two of its ships foul in
   the swing (btSwingFoul, each round her own anchor or hawse), before the shore and the other hulls are read. A fleet that already
   has the room is not moved. BT.roomOld keeps the drawn spacing. */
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
}

function btFleetFits() {
  const out = {};""")
rep("    S.forEach(s => { lo = Math.min(lo, s.sx); hi = Math.max(hi, s.sx); });",
    "    S.forEach(s => { const x = s.sx * (BT.room[s.side] || 1); lo = Math.min(lo, x); hi = Math.max(hi, x); });   // r440: at the room the swing needs")
rep("""  const fits = btFleetFits();
  BT.ships.forEach(s => {""", """  btSwingRoom();
  const fits = btFleetFits();
  BT.ships.forEach(s => {""")
rep("""    const sx = fits[s.fl] ? fits[s.fl].f(s.sx) : s.sx;      // r427: her place across a front fitted to its water
    s.tx = ox - (sx * Math.cos(hf) + s.sz * Math.sin(hf));
    s.tz = oz - sx * Math.sin(hf) + s.sz * Math.cos(hf);""", """    const kr = BT.room[s.side] || 1, sx = fits[s.fl] ? fits[s.fl].f(s.sx * kr) : s.sx * kr, sz = s.sz * kr;   // r427: her place across a front fitted to its water; r440: at swing room
    s.tx = ox - (sx * Math.cos(hf) + sz * Math.sin(hf));
    s.tz = oz - sx * Math.sin(hf) + sz * Math.cos(hf);""")
rep("curMs: 0, curTo: 0, anc: [], moor: [], way: 0,", "curMs: 0, curTo: 0, anc: [], moor: [], room: {}, way: 0,")
open(p,'w').write(s); print('ok')
