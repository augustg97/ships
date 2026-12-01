p='/Users/augustgweon/Ships/build/staging/r396/scripts/r396_edit.py'; s=open(p).read()
add = r'''
# 6. a ship at sea rides the water that is drawn under her
n='passage'
rep(n,"""  const fl = SHIPS_SEA.floatShip(PSG.ship, 0, 0, yaw, PSG.loa, t, wind,
                                 PSG.beam, PSG.draught);
  PSG.ship.rotation.z = fl.pitch;
  PSG.ship.rotation.x = fl.roll;
""","""  rideSea(PSG.ship, 0, 0, yaw, PSG.loa, t, wind, PSG.beam, PSG.draught);
""")
rep(n,"""      const mfl = SHIPS_SEA.floatShip(mh, mx, mz, yaw, e.loa, t, wind, e.beam, e.draught);
""","""      const mfl = rideSea(mh, mx, mz, myaw, e.loa, t, wind, e.beam, e.draught);
""")
rep(n,"""      mh.rotation.z = mfl.pitch; mh.rotation.x = mfl.roll;
""","")
rep(n,"""    const fl = SHIPS_SEA.floatShip(e.holder, -east, north, yaw, e.loa, t, wind,
                                   e.beam, e.draught);
""","""    const fl = rideSea(e.holder, -east, north, yaw, e.loa, t, wind, e.beam, e.draught);
""")
rep(n,"""    e.holder.rotation.z = fl.pitch;
    e.holder.rotation.x = fl.roll;
""","")
rep(n,"function psgShadow() {","""/* r396: A SHIP AT SEA RIDES THE WATER THAT IS DRAWN UNDER HER. SEA_VERT takes its waves at the patch's point PLUS uDrift, and
   carries each point of the surface sideways; until r396 a hull was floated on the waves of the undrifted point, so she stood on
   some other part of the sea, a metre over or under her own. Her axis went in as the yaw, 90 degrees out (a hull's x is laid
   along the holder's z, so she lies along (sin yaw, cos yaw)), and the pitch came back as a roll and the roll as a pitch. */
function rideSea(o, x, z, yaw, loa, t, wind, beam, draught) {
  const D = PSG.sea ? PSG.sea.material.uniforms.uDrift.value : { x: 0, y: 0 };
  const q = SHIPS_SEA.restAt(x + D.x, z + D.y, t, wind);
  const r = SHIPS_SEA.floatShip(o, q.x, q.z, Math.PI / 2 - yaw, loa, t, wind, beam, draught);
  o.rotation.x = -r.pitch; o.rotation.z = -r.roll;
  return r;
}

function psgShadow() {""")
rep(n,"window.SHIPS_PSG = { psgShadow,","window.SHIPS_PSG = { rideSea, psgShadow,")
n='sea'
rep(n,"/* ── float a ship on it ───","""/* r396: the resting point of the water that stands at x, z now: Gerstner's motion carries each point of the surface sideways by as
   much as it lifts it. Mirrors acc.xz in SEA_VERT; three steps bring it within a centimetre. */
function restAt(x, z, t, wind) {
  let a = x, b = z;
  for (let n = 0; n < 3; n++) {
    let ox = 0, oz = 0;
    for (let i = 0; i < SEA_WAVES.length; i++) {
      const W = SEA_WAVES[i], dl = Math.hypot(W[0], W[1]) || 1, dx = W[0] / dl, dz = W[1] / dl;
      const A = seaAmp(i, wind), k = 6.2831853 / W[2], co = Math.cos(k * (dx * a + dz * b) - Math.sqrt(9.81 / k) * k * t);
      const Q = Math.min(0.72 / Math.max(k * A * 4.0, 1e-4), 1.0);
      ox += Q * A * dx * co; oz += Q * A * dz * co;
    }
    a = x - ox; b = z - oz;
  }
  return { x: a, z: b };
}

/* ── float a ship on it ───""")
rep(n,"window.SHIPS_SEA = {","window.SHIPS_SEA = { restAt,")
'''
a="for k,v in F.items():"; assert s.count(a)==1
s=s.replace(a,add.lstrip('\n')+a); open(p,'w').write(s)
