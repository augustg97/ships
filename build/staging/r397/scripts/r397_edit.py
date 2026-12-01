"""r397's edits, from the saved HEAD files into a tree: r397_edit.py <web dir> <shaders dir>. Every replacement asserted."""
import sys
S='/Users/augustgweon/Ships/build/staging/r397/'; W,SH=sys.argv[1].rstrip('/')+'/',sys.argv[2].rstrip('/')+'/'
class F:
    def __init__(s,src,dst): s.t=open(src).read(); s.d=dst
    def rep(s,a,b,n=1): assert s.t.count(a)==n,(s.d,s.t.count(a),a[:70]); s.t=s.t.replace(a,b)
    def cut(s,a,b,new): i=s.t.index(a); j=s.t.index(b,i); s.t=s.t[:i]+new+s.t[j:]
    def save(s): open(s.d,'w').write(s.t)
# ── the vertex stage: the waves this mesh can carry ──
v=F(S+'shaders.head/SEA_VERT.vert.glsl',SH+'SEA_VERT.vert.glsl')
v.rep("varying vec3 vP; varying vec2 vUv; varying vec3 vN; varying float vCrest;","varying vec3 vP; varying vec2 vUv;")
v.rep("varying float vSig;   // r396: the standard deviation of the surface, so a crest is high against its own sea\nuniform float uTime, uWind;","uniform float uTime, uWind;\n#include \"WAVE_MESH.chunk.glsl\"")
v.cut("  vec3 nrm = vec3(0.0, 1.0, 0.0);","  for (int i","""  /* r397: a wave is drawn in the mesh only where the mesh has the points to hold it; what it cannot hold is in the
     normal, which SEA_FRAG takes wave by wave at every pixel. Read at a vertex, a 13 m wave on rings 30 m apart came out
     as level bars across the far water. */
  float ring = length(position.xy);
""")
v.rep("uniform vec4 uWave[4];","uniform vec4 uWave[8];   // r397: eight, so a wind's sea has two headings in each of its four bands; a short table leaves the rest at 0")
v.rep("i < 4; i++) {","i < 8; i++) {\n    if (uWave[i].w <= 0.0) continue;")
v.rep("float ph = k * dot(d, P.xz + uDrift) - c * k * uTime;","float ph = k * dot(d, P.xz + uDrift) - c * k * uTime + crestPhase(P.xz + uDrift, d, k, c * k, uTime);")
v.rep("float L = uWave[i].z;","float L = max(uWave[i].z, 0.1);")
v.cut("    acc.x += Q * A * d.x * co;","  }\n  P += acc;","""    A *= meshVis(ring, L);
    acc.x += Q * A * d.x * co;
    acc.z += Q * A * d.y * co;
    acc.y += A * s;
""")
v.rep("  vN = normalize(nrm);\n  vCrest = crest; vSig = sqrt(var);\n","")
v.rep("  gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);","  gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);\n  if (uBack > 0.5) gl_Position.z = gl_Position.w * 0.99999;   // r397: the Action's second water stands at the far plane, so it is shaded only where nothing else was drawn")
v.rep("uniform vec2 uDrift;","uniform float uBack;\nuniform vec2 uDrift;")
v.save()
open(SH+'WAVE_MESH.chunk.glsl','w').write("""/* ── WHAT A MESH OF WATER CAN CARRY (round 397). uMesh is how far apart its points stand, as a share of their distance from
   its middle. A wave keeps its height while five points stand on it and has lost it at two and a half. sea.js has the same
   law, and floats a hull on what is left. A mesh that gives no uMesh carries everything. */
uniform float uMesh;
float meshVis(float r, float L) { return 1.0 - smoothstep(L / 5.0, L / 2.5, r * uMesh); }
/* ── A CREST HAS ENDS (round 397). One sine to a wave runs unbroken to the horizon, and eight of them cross in a lattice. A real
   train is a narrow band, so its crests are some wavelengths long and come in groups; the phase of each wave is carried back
   and forth along and across its run over nine and fifteen wavelengths, and the pattern travels at the group velocity, half the
   wave's own. sea.js has the same law (crestPhase). Class figures. */
float crestPhase(vec2 X, vec2 d, float k, float w, float t) {
  vec2 n = vec2(-d.y, d.x), Y = X - d * (0.5 * w / k * t);
  return 1.5 * sin(k * 0.11 * dot(n + 0.35 * d, Y) + 37.0 * k) + 1.5 * sin(k * 0.067 * dot(n - 0.60 * d, Y) + 91.0 * k);
}
""")
# ── the fragment stage ──
f=F(S+'shaders.head/SEA_FRAG.frag.glsl',SH+'SEA_FRAG.frag.glsl')
f.rep("varying vec3 vP; varying vec2 vUv; varying vec3 vN; varying float vCrest;","varying vec3 vP; varying vec2 vUv;\n#include \"WAVE_MESH.chunk.glsl\"\nuniform vec4 uWave[8];        /* the same table the mesh was displaced by */")
f.rep("varying float vSig;          /* this sea's own standard deviation, metres */\n","")
f.rep("""  vec2 rp = vP.xz * 0.42;""","""  /* r397: THE SWELL'S NORMAL, WAVE BY WAVE, AT EVERY PIXEL. px is the water one pixel covers across the line of sight and fr along
     it; a sea is never looked at flatter than its own slopes stand, a tenth. A wave fades as its length comes down to the pixel's,
     and the slope that is lost with it (lost, the mean square) is not forgotten: it widens the sun's glitter and lifts the angle
     the sky is seen at. */
  float px = 2.0 * length(uCam - vP) / max(uRip, 200.0);
  float fr = px / sqrt(V.y * V.y + 0.01);
  vec2 hv = normalize(V.xz + vec2(1e-5, 0.0));
  vec3 wn = vec3(0.0, 1.0, 0.0);
  float crest = 0.0, varAll = 0.0, varSeen = 0.0, lost = 0.0;
  for (int i = 0; i < 8; i++) {
    if (uWave[i].w <= 0.0) continue;
    vec2  d = normalize(uWave[i].xy);
    float A = uWave[i].w;
    float k = 6.2831853 / max(uWave[i].z, 0.1);
    float seen = 1.0 - smoothstep(0.9, 5.0, k * length(vec2(dot(d, hv) * fr, dot(d, vec2(-hv.y, hv.x)) * px)));
    float e = 0.5 * A * A;
    varAll += e; varSeen += e * seen * seen;
    lost += k * k * e * (1.0 - seen * seen);
    if (seen <= 0.0) continue;                 // nothing of it shows: no sines
    float om = sqrt(9.81 * k), ph = k * dot(d, vRest + uDrift) - om * uTime + crestPhase(vRest + uDrift, d, k, om, uTime);
    float Q = min(0.72 / max(k * A * 4.0, 1e-4), 1.0);
    float s = sin(ph), co = cos(ph);
    wn.x -= d.x * k * A * co * seen;
    wn.z -= d.y * k * A * co * seen;
    wn.y -= Q * k * A * s * seen;
    crest += A * s * seen;
  }
  wn = normalize(wn);

  vec2 rp = vP.xz * 0.42;""")
f.rep("vec3 N = normalize(vN + vec3(","vec3 N = normalize(wn + vec3(")
f.rep("smoothstep(0.0, 0.9, vCrest)","smoothstep(0.0, 0.9, crest)")
f.rep("float fres = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);","float nv = max(dot(N, V), 0.0);\n  float fres = 0.02 + 0.98 * pow(1.0 - min(1.0, sqrt(nv * nv + 0.5 * lost)), 5.0);")
f.rep("clamp(R.y, 0.0, 1.0));","clamp(sqrt(R.y * R.y + 2.0 * lost), 0.0, 1.0));")
f.rep("  float spec = pow(max(dot(N, Hv), 0.0), rough);","  float wide = 1.0 / (1.0 + 0.5 * lost * rough);       // the lost slopes spread the same light over a wider road\n  float spec = pow(max(dot(N, Hv), 0.0), rough * wide) * wide;")
f.cut("  cut = 0.823 * cut + 0.306;","  col = mix(col, vec3(0.86, 0.90, 0.92) * sunless, clamp(foam","""  float patchN = (fbm((vRest + uDrift) * 0.055 + vec2(drift * 0.10, 0.0)) - 0.485) / 0.123;
  /* r397: what a pixel is too wide to show of the crests and of the patches is a spread about what it does show, and the
     share of it over the cut is a normal tail (0.5 exp(-0.717x - 0.416x^2), within 2 per cent to x = 3), so the far sea
     keeps its share of white. cut is for a normal surface and 0.823 cut + 0.306 for this one, whose four waves and noise
     have thinner tails (fitted over 4-15 m/s, r396 fit.py). */
  float patchSeen = 1.0 - smoothstep(0.5, 2.0, 0.055 * fr);
  float shown = 0.36 * varSeen / max(varAll, 1e-6) + 0.64 * patchSeen * patchSeen;
  float high = 0.60 * crest / max(sqrt(varAll), 0.02) + 0.80 * patchN * patchSeen;
  float over = (mix(cut, 0.823 * cut + 0.306, shown) - high) / sqrt(1.0 - shown + 0.0034);
  float tail = 0.5 * exp(-0.717 * abs(over) - 0.416 * over * over);
  float streak = fbm(vP.xz * 0.9 + vec2(drift * 1.2, 0.0));
  float streakFade = 1.0 - smoothstep(uRip * 0.35, uRip * 1.2, dist);
  float foam = (over > 0.0 ? tail : 1.0 - tail) * mix(0.485, smoothstep(0.36, 0.62, streak), streakFade);
""")
f.save()
# ── sea.js ──
s=F(S+'sea.head.js',W+'js/sea.js')
s.rep("""/* Flattened for the uniform,""","""/* r397: A SEA IS A WIND, whose table is the one above, OR A TABLE OF ITS OWN ([dirX, dirZ, wavelength, amplitude] up to eight times,
   the amplitude finished). Everything here that asks about water takes either. */
function seaTable(sea) { return Array.isArray(sea) ? sea : SEA_WAVES.map((w, i) => [w[0], w[1], w[2], seaAmp(i, sea)]); }

/* ── A WIND'S OWN SEA, ON THE WATER IT HAS BLOWN OVER (round 397) ───────────────────────────────────
   The waves of a strait are not the ocean's. The Shore Protection Manual (1977) gives the significant height and period from
   the wind U (m/s), the fetch F (m) and the depth d (m); a wind that has blown for 12 hours has raised no more than the fetch that
   12 hours' growth is equal to. The energy is laid over four bands of a JONSWAP spectrum, and
   in each band over two waves that run either side of the wind, farther off it as they are shorter, and a little apart in frequency
   (class figures): one wave to a band came out as parallel ridges to the horizon, and a wind sea's crests are short. `to` is where the wind goes, a compass bearing in
   radians, in the frame where +x is west and +z is north. */
function windSea(U, F, d, to) {
  const g = 9.81, th = Math.tanh; U = Math.max(0.5, U);
  let lo = 0, hi = 16;
  for (let n = 0; n < 40; n++) { const m = (lo + hi) / 2;
    if (6.5882 * Math.exp(Math.sqrt(Math.max(0, 0.0161 * m * m - 0.3692 * m + 2.2024)) + 0.8798 * m) < g * 43200 / U) lo = m; else hi = m; }
  const X = Math.min(g * (isFinite(F) ? F : 8e5) / (U * U), Math.exp(lo)), D = g * (d || 200) / (U * U);
  const a = th(0.530 * Math.pow(D, 0.75)), b = th(0.833 * Math.pow(D, 0.375));
  const Hs = 0.283 * U * U / g * a * th(0.0125 * Math.pow(X, 0.42) / a), Tp = 7.54 * U / g * b * th(0.077 * Math.pow(X, 0.25) / b) / 0.95;
  const J = f => Math.pow(f, -5) * Math.exp(-1.25 * Math.pow(f, -4)) * Math.pow(3.3, Math.exp(-(f - 1) * (f - 1) / (2 * (f < 1 ? 0.0049 : 0.0081))));
  const B = [[0.6, 0.92], [0.92, 1.12], [1.12, 1.7], [1.7, 3.5]].map(([p, q]) => { let e = 0, m = 0; for (let n = 0; n < 40; n++) { const f = p + (q - p) * (n + 0.5) / 40, j = J(f) * (q - p) / 40; e += j; m += j * f; } return [e, m / e]; });
  const E = B.reduce((q, w) => q + w[0], 0), off = [[11, -15], [17, -12], [31, -26], [48, -41]], out = [];
  B.forEach(([e, f], i) => off[i].forEach((a, n) => { const h = to + a * Math.PI / 180, F = f * (n ? 0.965 : 1.035); out.push([-Math.sin(h), Math.cos(h), g * Tp * Tp / (6.2831853 * F * F), Math.sqrt(Hs * Hs / 16 * e / E)]); }));
  return Object.assign(out, { Hs, Tp });
}

/* WAVE_MESH.chunk.glsl's crestPhase, line for line. */
function crestPhase(x, z, dx, dz, k, w, t) {
  const nx = -dz, nz = dx, v = 0.5 * w / k * t, a = x - dx * v, b = z - dz * v;
  return 1.5 * Math.sin(k * 0.11 * ((nx + 0.35 * dx) * a + (nz + 0.35 * dz) * b) + 37.0 * k) + 1.5 * Math.sin(k * 0.067 * ((nx - 0.60 * dx) * a + (nz - 0.60 * dz) * b) + 91.0 * k);
}

/* WAVE_MESH.chunk.glsl's law: what a mesh whose points stand `mesh` of their distance apart still draws of a wave at r. */
function meshVis(r, L, mesh) { const k = Math.max(0, Math.min(1, ((r * (mesh || 0)) - L / 5) / (L / 5))); return 1 - k * k * (3 - 2 * k); }
function seaDrawn(sea, r, mesh) { return seaTable(sea).map(w => [w[0], w[1], w[2], w[3] * meshVis(r, w[2], mesh), w[3]]); }

/* ── A HULL ON THE WATER THAT IS DRAWN UNDER HER, in every scene (round 397; rideSea had it at sea alone). x, z in the scene; `drift`
   is the water's uDrift; `r` her distance from the middle of the mesh. `along` is the local axis her length lies on: 'z' at sea and in
   the Action, where a holder is turned by her course, 'x' in the Shipwright. Until r397 the Action's ships rose and fell by a
   sine of their own, and the Shipwright's floated as if she had never been turned, with her roll the wrong way over. */
function rideWater(o, x, z, yaw, along, loa, t, sea, beam, draught, drift, r, mesh) {
  const T = seaDrawn(sea, r || 0, mesh), D = drift || { x: 0, y: 0 }, q = restAt(x + D.x, z + D.y, t, T);
  const f = floatShip(o, q.x, q.z, along === 'z' ? Math.PI / 2 - yaw : -yaw, loa, t, T, beam, draught);
  o.rotation.order = 'YXZ';
  if (along === 'z') { o.rotation.x = -f.pitch; o.rotation.z = -f.roll; } else { o.rotation.z = f.pitch; o.rotation.x = -f.roll; }
  return f;
}

/* Flattened for the uniform,""")
s.rep("return SEA_WAVES.map((w, i) => new THREE.Vector4(w[0], w[1], w[2], seaAmp(i, wind)));","return Array.from({ length: 8 }, (_, i) => { const w = seaTable(wind)[i] || [1, 0, 1, 0]; return new THREE.Vector4(w[0], w[1], w[2], w[3]); });")
s.rep("for (let i = 0; i < SEA_WAVES.length && i < arr.length; i++) arr[i].w = seaAmp(i, wind);","const T = seaTable(wind);\n  arr.forEach((u, i) => { const w = T[i] || [1, 0, 1, 0]; u.set(w[0], w[1], w[2], w[3]); });")
s.rep("  const w = wind === undefined ? 7.0 : wind;\n","  const T = seaTable(wind);\n")
s.rep("  for (let i = 0; i < SEA_WAVES.length; i++) {\n    const W = SEA_WAVES[i];\n    const dl = Math.hypot(W[0], W[1]) || 1;\n    const dx = W[0] / dl, dz = W[1] / dl;\n    const L = W[2];\n    const A = seaAmp(i, w);","  for (let i = 0; i < T.length; i++) {\n    const W = T[i];\n    const dl = Math.hypot(W[0], W[1]) || 1;\n    const dx = W[0] / dl, dz = W[1] / dl;\n    const L = W[2];\n    const A = W[3];")
s.rep("    const Q = Math.min(0.72 / Math.max(k * A * 4.0, 1e-4), 1.0);\n    y  += A * s;","    const Q = Math.min(0.72 / Math.max(k * (W[4] === undefined ? A : W[4]) * 4.0, 1e-4), 1.0);\n    y  += A * s;")
s.rep("  let a = x, b = z;\n  for (let n","  let a = x, b = z;\n  const T = seaTable(wind);\n  for (let n")
s.rep("    for (let i = 0; i < SEA_WAVES.length; i++) {\n      const W = SEA_WAVES[i], dl","    for (let i = 0; i < T.length; i++) {\n      const W = T[i], dl")
s.rep("const A = seaAmp(i, wind), k = 6.2831853 / W[2], co","const A = W[3], k = 6.2831853 / W[2], co")
s.rep("      const Q = Math.min(0.72 / Math.max(k * A * 4.0, 1e-4), 1.0);\n      ox","      const Q = Math.min(0.72 / Math.max(k * (W[4] === undefined ? A : W[4]) * 4.0, 1e-4), 1.0);\n      ox")
s.rep("  let y = 0, pitch = 0, roll = 0;\n  for (let i = 0; i < SEA_WAVES.length; i++) {\n    const W = SEA_WAVES[i];","  let y = 0, pitch = 0, roll = 0;\n  const T = seaTable(wind);\n  for (let i = 0; i < T.length; i++) {\n    const W = T[i];")
s.rep("    const A = seaAmp(i, wind);\n    const k = 6.2831853 / W[2];","    const A = W[3];\n    const k = 6.2831853 / W[2];")
s.rep("    const ph = k * (dx * x + dz * z) - c * k * t;","    const ph = k * (dx * x + dz * z) - c * k * t + crestPhase(x, z, dx, dz, k, c * k, t);",2)
s.rep("co = Math.cos(k * (dx * a + dz * b) - Math.sqrt(9.81 / k) * k * t);","om = Math.sqrt(9.81 * k), co = Math.cos(k * (dx * a + dz * b) - om * t + crestPhase(a, b, dx, dz, k, om, t));")
s.rep("window.SHIPS_SEA = { restAt,","window.SHIPS_SEA = { crestPhase, seaTable, windSea, meshVis, seaDrawn, rideWater, restAt,")
s.save()
# ── passage.js ──
p=F(S+'passage.head.js',W+'js/passage.js')
p.cut("  const q = SHIPS_SEA.restAt(x + D.x","}\n\nfunction psgShadow","  return SHIPS_SEA.rideWater(o, x, z, yaw, 'z', loa, t, wind, beam, draught, D, Math.hypot(x, z), PSG.mesh);\n")
p.rep("  const g = radialDisc(2.0, SEA_R, 340, 256, 6371000.0);\n","  const g = radialDisc(2.0, SEA_R, 340, 256, 6371000.0);\n  PSG.mesh = discMesh(2.0, SEA_R, 340, 256);\n")
p.rep("      uWind: { value: 7.0 }, uScale","      uMesh: { value: PSG.mesh },\n      uWind: { value: 7.0 }, uScale")
p.rep("function radialDisc(","/* r397: how far apart that disc's points stand, as a share of their distance from its middle: the larger of its two spacings */\nfunction discMesh(r0, r1, rings, seg) { return Math.max(Math.pow(r1 / r0, 1 / (rings - 1)) - 1, 2 * Math.PI / seg); }\nfunction radialDisc(")
p.rep("rideSea,","rideSea, discMesh,")
p.save()
# ── battle.js ──
b=F(S+'battle.head.js',W+'js/battle.js')
b.rep("  BT.sea = new THREE.Mesh(window.SHIPS_PSG.radialDisc(40, 26000, 260, 256, 6371000),","  BT.mesh = window.SHIPS_PSG.discMesh(20, 70000, 300, 288);   // r397: 2.8 per cent, so a 60 m wave stands whole in the mesh to 430 m and a 120 m swell to 860. 70 km: the horizon of an eye 380 m up; at 26 km the water stopped short of it and the sky showed between\n  BT.sea = new THREE.Mesh(window.SHIPS_PSG.radialDisc(20, 70000, 300, 288, 6371000),")
b.rep("      o.rotation.y = Math.PI / 2;\n","      o.rotation.y = Math.PI / 2;\n      o.position.y = -(proto.userData.waterlineY || 0);   // r397: she floats on her marks, as she does at sea; the Action set the hull's own zero on the water\n")
b.rep("                uWave: { value: SHIPS_SEA.seaWaveUniform() },\n","                uWave: { value: SHIPS_SEA.seaWaveUniform() }, uMesh: { value: BT.mesh }, uBack: { value: 0 },   // the two seas share one program: a uniform one of them leaves out is the other's\n")
b.rep("obj: holder, side, P, loa: ves.hull.loa,","obj: holder, side, P, loa: ves.hull.loa, beam: ves.hull.beam, draught: ves.hull.draught,")
b.rep("  const CARD = ['N','NNE'","""  /* r397: the day's own sea: its wind over the fetch and the depth the record gives it (battles.json, seaProvenance) */
  BT.waves = SHIPS_SEA.windSea(BT.tws, d.fetch * 1000, d.depth, (d.w + 180) * Math.PI / 180);
  SHIPS_SEA.updateWaveUniform(BT.sea.material.uniforms.uWave.value, BT.waves);
  const CARD = ['N','NNE'""")
i=b.t.index("  /* The camera floats above the water, off the title fleet's flank"); j=b.t.index("  BT.cam.lookAt(cx, 12, cz);\n")+len("  BT.cam.lookAt(cx, 12, cz);\n")
blk=b.t[i:j]; b.t=b.t[:i]+b.t[j:]
b.rep("  BT.ships.forEach(s => {\n    /* the record can say",blk.rstrip()+"\n\n  BT.ships.forEach(s => {\n    /* the record can say")
b.rep("  BT.sea.position.set(cx, 0, cz);\n","")
b.rep("    o.rotation.set(0, -s.hd, 0);           // compass to yaw: the frame's one sign, again\n","""    o.rotation.set(0, -s.hd, 0);           // compass to yaw: the frame's one sign, again
    /* r397: on the water that is drawn under her, and as far down as the Earth has fallen away there */
    const off = Math.hypot(s.x - BT.cam.position.x, s.z - BT.cam.position.z);
    const ride = SHIPS_SEA.rideWater(o, s.x, s.z, -s.hd, 'z', s.loa, BT.t, BT.waves, s.beam, s.draught, null, off, BT.mesh);
    o.position.y = ride.y - off * off / (2 * 6371000);
""")
b.rep("    o.rotateZ(heel);\n    o.rotateX(Math.sin(BT.t * 0.7 + s.phase) * 0.016);\n    o.position.y = Math.sin(BT.t * 0.62 + s.phase) * 0.45 - 0.2;\n","    o.rotateZ(heel);\n")
b.rep("depthWrite: false, uniforms: { ...BT.sea.material.uniforms, uHasDepth: { value: 0 } } }));","depthWrite: false, uniforms: { ...BT.sea.material.uniforms, uHasDepth: { value: 0 }, uBack: { value: 1 } } }));")
b.rep("BT.seaBack.renderOrder = -500;","BT.seaBack.renderOrder = 3;")
b.save()
# ── shipwright.js ──
w=F('/Users/augustgweon/Ships/build/staging/r397/shipwright.head.js',W+'js/shipwright.js')
w.rep("  const gg = window.SHIPS_PSG.radialDisc(40, 26000, 150, 192, 6371000);","  /* r397: from 2 m, as the close-up's. From 40 the water about a ship was a fan of flat triangles 40 m long. */\n  SW.mesh = window.SHIPS_PSG.discMesh(2, 26000, 240, 192);\n  const gg = window.SHIPS_PSG.radialDisc(2, 26000, 240, 192, 6371000);")
w.rep("uWave: { value: SHIPS_SEA.seaWaveUniform(6.5) } },","uWave: { value: SHIPS_SEA.seaWaveUniform(6.5) }, uMesh: { value: SW.mesh } },")
w.cut("      const r = SHIPS_SEA.floatShip(e.obj, e.obj.position.x, 0, 0, len, t, 6.5,","    });\n  } else if","      SHIPS_SEA.rideWater(e.obj, e.obj.position.x, 0, e.obj.rotation.y, 'x', len, t, 6.5, h.beam, h.draught, null,\n        Math.abs(e.obj.position.x - SW.ground.position.x), SW.mesh);\n")
w.save()
# ── yard.js: the last scene whose water was two triangles and whose ship rode a sine ──
y=F(S+'yard.head.js',W+'js/yard.js')
y.rep("  const seaG = new THREE.PlaneGeometry(1, 1, 1, 1);\n","  /* r397: the disc, the waves and the rider the other scenes have; it was two triangles with no wave table, under a ship that rose and\n     fell by a sine of her own and heeled by the bow */\n  YARD.mesh = window.SHIPS_PSG.discMesh(2, 26000, 240, 192);\n  const seaG = window.SHIPS_PSG.radialDisc(2, 26000, 240, 192, 6371000);\n")
y.rep("uWind: { value: 8 }, uScale: { value: 60 } },","uWind: { value: 8 }, uScale: { value: 60 }, uRip: { value: 3000 }, uMesh: { value: YARD.mesh }, uWave: { value: SHIPS_SEA.seaWaveUniform(8.5) } },")
y.rep("  YARD.sea.scale.set(L * 60, L * 60, 1);\n","")
y.cut("  YARD.ship.rotation.z = heel + Math.sin","\n  YARD.sea.material.uniforms.uTime","""  SHIPS_SEA.rideWater(YARD.ship, 0, 0, 0, 'x', L, t, wind, H.beam, H.draught, null, 0, YARD.mesh);
  YARD.ship.rotation.x += heel;
""")
y.rep("uniforms.uCam.value.copy(YARD.cam.position);","uniforms.uCam.value.copy(YARD.cam.position);\n  YARD.sea.material.uniforms.uRip.value = SHIPS_SEA.rippleRange(YARD.cam, YARD.renderer.domElement.height);")
y.save()
