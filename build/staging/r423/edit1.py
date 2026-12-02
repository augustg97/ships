import sys
p='web/js/battle.js'; s=open(p).read()
def rep(a,b,n=1):
    global s
    c=s.count(a); assert c==n,(c,a[:70]); s=s.replace(a,b)
# btRides takes the stream under the hull
rep("""function btRides() {
  const w = 1025 * BT.curMs * BT.curMs, a = 1.2 * 3 * BT.tws * BT.tws, wTo = (BT.wind + 180) * Math.PI / 180;
  const fx = -Math.sin(BT.curTo) * w - Math.sin(wTo) * a, fz = Math.cos(BT.curTo) * w + Math.cos(wTo) * a;
""","""/* r423: `sv` is the stream under her [west, north] m/s (btStreamHere); with none she takes the day's stream, uniform */
function btRides(sv) {
  const a = 1.2 * 3 * BT.tws * BT.tws, wTo = (BT.wind + 180) * Math.PI / 180;
  let fx, fz;
  if (sv) { const m = 1025 * Math.hypot(sv[0], sv[1]); fx = m * sv[0]; fz = m * sv[1]; }
  else { const w = 1025 * BT.curMs * BT.curMs; fx = -Math.sin(BT.curTo) * w; fz = Math.cos(BT.curTo) * w; }
  fx -= Math.sin(wTo) * a; fz += Math.cos(wTo) * a;
""")
# helper after btStreamVel
rep("""/* r422: the fastest the day's stream runs in the field, and where */""",
"""/* r423: THE STREAM UNDER A HULL. Until r423 every hull, anchored or under way, rode the day's one stream, the basin's rate at the
   anchor, while the field drawn under her ran three times as fast in the neck. A ship goes with the water she is in: her drift over
   the ground, the heading she lies to at anchor, the water going by her at anchor (her wake) and what her helm allows for are all
   read from the field at her own position. Null where the day has no field, and then every caller keeps its old uniform arithmetic,
   so a battle without `streamSections` is unchanged to the bit. */
function btStreamHere(x, z) { return BT.strm ? btStreamVel(x, z) : null; }
/* r422: the fastest the day's stream runs in the field, and where */""")
# btPlace
rep("""    const lies = btAnchored(s) ? btRides() : btLies(s, h + s.face);""",
"""    const lies = btAnchored(s) ? btRides(btStreamHere(s.tx, s.tz)) : btLies(s, h + s.face);""")
rep("""    if (snap) { s.x = s.tx; s.z = s.tz; s.hd = lies; s.spd = s.thru = Math.max(0, -Math.sin(s.hd) * (BT.wayX + Math.sin(BT.curTo) * BT.curMs) + Math.cos(s.hd) * (BT.wayZ - Math.cos(BT.curTo) * BT.curMs)); }""",
"""    if (snap) {
      const sv = btStreamHere(s.tx, s.tz), sX = sv ? sv[0] : -Math.sin(BT.curTo) * BT.curMs, sZ = sv ? sv[1] : Math.cos(BT.curTo) * BT.curMs;
      s.x = s.tx; s.z = s.tz; s.hd = lies; s.spd = s.thru = Math.max(0, -Math.sin(s.hd) * (BT.wayX - sX) + Math.cos(s.hd) * (BT.wayZ - sZ));
    }""")
# btFrame
rep("""    const anchored = btAnchored(s);
    /* steer for the station""","""    const anchored = btAnchored(s);
    /* r423: the water she is in (btStreamHere), or the day's one stream where there is no field */
    const sv = btStreamHere(s.x, s.z), sX = sv ? sv[0] : strX, sZ = sv ? sv[1] : strZ;
    s.strV = [sX, sZ];
    /* steer for the station""")
rep("""      vx += BT.wayX - strX; vz += BT.wayZ - strZ;""","""      vx += BT.wayX - sX; vz += BT.wayZ - sZ;""")
rep("""      let e = btRides() - s.hd;""","""      let e = btRides(sv) - s.hd;""")
rep("""      s.thru = BT.curMs * Math.cos(s.hd - BT.curTo + Math.PI);          // the stream goes by a ship at anchor""",
"""      s.thru = sv ? Math.sin(s.hd) * sX - Math.cos(s.hd) * sZ               // the stream goes by a ship at anchor
                  : BT.curMs * Math.cos(s.hd - BT.curTo + Math.PI);""")
rep("""      const nx = s.x + (-Math.sin(s.hd) * s.spd + strX - BT.wayX) * dt;
      const nz = s.z + (Math.cos(s.hd) * s.spd + strZ - BT.wayZ) * dt;""","""      const nx = s.x + (-Math.sin(s.hd) * s.spd + sX - BT.wayX) * dt;
      const nz = s.z + (Math.cos(s.hd) * s.spd + sZ - BT.wayZ) * dt;""")
# fireships
rep("""    f.x += (strX + wx * KN - BT.wayX) * dt; f.z += (strZ + wz * KN - BT.wayZ) * dt;""",
"""    const sv = btStreamHere(f.x, f.z);                  // r423: a fireship drifts with the water she is in, like any hull
    f.x += ((sv ? sv[0] : strX) + wx * KN - BT.wayX) * dt; f.z += ((sv ? sv[1] : strZ) + wz * KN - BT.wayZ) * dt;""")
rep("btStreamVel, btStreamPeak, btRides,","btStreamVel, btStreamHere, btStreamPeak, btRides,")
open(p,'w').write(s); print('ok')
