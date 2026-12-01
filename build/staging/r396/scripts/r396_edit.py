import os,sys
R='/Users/augustgweon/Ships/'; S=R+'build/staging/r396/'
def src(n): return open(S+('shaders.head/'+n if n.endswith('.glsl') else n+'.head.js')).read()
F={}
def rep(n,a,b,k=1):
    if n not in F: F[n]=src(n)
    assert F[n].count(a)==k,(n,F[n].count(a),a[:70]); F[n]=F[n].replace(a,b)
# 1. the shadow map's reader is its own chunk, so the water can take it
L=src('LIGHT.chunk.glsl'); i=L.index('/* ── WHAT STANDS BETWEEN'); sh=L[i:]
F['LIGHT.chunk.glsl']=L[:i]+'#include "SHADOW.chunk.glsl"\n'
sh=sh.replace("c.z > 1.0 || c.z < 0.0) return 1.0;","c.z < 0.0) return 1.0;\n  c.z = min(c.z, 0.9999);                        // r396: the water past the map's far side is behind everything in it")
assert 'r396' in sh
sh=sh.replace("A scene with no map, or a point off it, is in the sun. */","A scene with no map, or a point off it, is in the sun.\n   The includer declares uSun. r396: the water takes it too (SEA_FRAG). */"); assert 'SEA_FRAG' in sh
F['SHADOW.chunk.glsl']=sh
# 2. the water
n='SEA_FRAG.frag.glsl'
rep(n,'uniform sampler2D uDepth;      // the globe','''#include "SHADOW.chunk.glsl"
uniform vec4 uShoreB;          // r396: uHasDepth 2: uDepth is the Action's own patch, and these its bounds (lon0, lat0, lon1, lat1), degrees
uniform sampler2D uDepth;      // the globe''')
rep(n,'''  vec2 uv = seaUV(p, cl);
''','''  vec2 uv = seaUV(p, cl);
  if (uHasDepth > 1.5) {
    vec2 q = vec2((uv.x - 0.5) * 360.0, (0.5 - uv.y) * 180.0);
    q = (q - uShoreB.xy) / (uShoreB.zw - uShoreB.xy);
    if (q.x <= 0.0 || q.x >= 1.0 || q.y <= 0.0 || q.y >= 1.0) return -30.0;
    uv = vec2(q.x, 1.0 - q.y);
  }
''')
rep(n,'''  vec3 body = mix(shal, deep, clamp(dist / (uScale * 8.0), 0.0, 1.0));
''','''  vec3 body = mix(shal, deep, clamp(dist / (uScale * 8.0), 0.0, 1.0));
  /* r396: a ship's shadow on the water. The light that comes back out of it, the glitter and the white water lose the sun
     and keep the sky's share; what the surface reflects of the sky is the same in the shadow as out of it. */
  float vis = shadowOn(vP, vec3(0.0, 1.0, 0.0));
  float sunless = mix(0.38, 1.0, vis);             // class: LIGHT's sky against its sun at 48 degrees
  body *= sunless;
''')
rep(n,"spec * (1.6 * facet) * fres * 4.0;","spec * (1.6 * facet) * fres * 4.0 * vis;")
a=F[n].index("  float breakF = smoothstep(6.0"); b=F[n].index("  col = mix(col, vec3(0.86, 0.90, 0.92)")
F[n]=F[n][:a]+'''  /* r396: HOW MUCH OF THE SEA IS WHITE IS MEASURED: Monahan and O'Muircheartaigh (1980), W = 3.84e-6 U^3.41, 0.3 per cent
     of the surface at 7 m/s, 3 per cent at 14. A breaker stands where the crest is high against this sea's own
     waves AND in a patch some tens of metres long, so the two together, at unit variance, are cut at the height that a share
     W of a normal surface stands above (Abramowitz and Stegun 26.2.23). Until r396 the crest was in metres against a
     fixed 0.9, so in a force 6 every crest broke along its whole length and the whitecaps lay in level bands. */
  float W = clamp(3.84e-6 * pow(max(uWind, 0.1), 3.41) / 0.485, 1e-5, 0.4);   // 0.485: the share of a breaker's patch that is white
  float tq = sqrt(-2.0 * log(W));
  float cut = tq - (2.515517 + tq * (0.802853 + tq * 0.010328)) / (1.0 + tq * (1.432788 + tq * (0.189269 + tq * 0.001308)));
  cut = 0.823 * cut + 0.306;                       // four waves and a noise have thinner tails than a normal surface: fitted over 4-15 m/s (r396 fit.py)
  float patchN = (fbm((vRest + uDrift) * 0.055 + vec2(drift * 0.10, 0.0)) - 0.485) / 0.123;
  float high = 0.60 * vCrest / max(vSig, 0.02) + 0.80 * patchN;
  float streak = fbm(vP.xz * 0.9 + vec2(drift * 1.2, 0.0));
  float streakFade = 1.0 - smoothstep(uRip * 0.35, uRip * 1.2, dist);
  float foam = smoothstep(cut - 0.10, cut + 0.10, high) * mix(0.485, smoothstep(0.36, 0.62, streak), streakFade);
'''+F[n][b:]
rep(n,"  col = mix(col, vec3(0.86, 0.90, 0.92), clamp(foam","  col = mix(col, vec3(0.86, 0.90, 0.92) * sunless, clamp(foam")
rep(n,"vec3(0.88, 0.92, 0.94), w);","vec3(0.88, 0.92, 0.94) * sunless, w);")
rep(n,"varying vec2 vRest;          /*","uniform vec2 uDrift;         /* the ground under the patch, see SEA_VERT: a breaker stays where it broke */\nvarying float vSig;          /* this sea's own standard deviation, metres */\nvarying vec2 vRest;          /*")
n='SEA_VERT.vert.glsl'
rep(n,"varying vec2 vRest;\n","varying vec2 vRest;\nvarying float vSig;   // r396: the standard deviation of the surface, so a crest is high against its own sea\n")
rep(n,"  float crest = 0.0;\n","  float crest = 0.0, var = 0.0;\n")
rep(n,"    crest += s * uWave[i].w;\n","    crest += s * uWave[i].w; var += 0.5 * A * A;\n")
rep(n,"  vCrest = crest;\n","  vCrest = crest; vSig = sqrt(var);\n")
# 3. the Action's land and sea share the raster, pixel by pixel
n='BT_LAND_VERT.vert.glsl'
rep(n,'''  float e = shoreElev(vLL);
  vE = e;''','''  /* r396: no lower than 3 m under the sea. A chord from a hill to a -30 m "outside" vertex put the foot of every far
     coast under the water it stands before. vE is the DRAWN height, so it is clamped with it. */
  float e = max(shoreElev(vLL), -3.0);
  vE = e;''')
n='BT_LAND_FRAG.frag.glsl'
a=src(n).index("  /* underwater ground belongs"); b=src(n).index("  float dist = length(vP - uCam);")
F[n]=src(n)[:a]+'''  /* ── r396: THE RASTER DIVIDES THE PIXELS, as it does in the close-up. The sea and the land are two discs whose rings do
     not match, so beyond 2 km their chords cross wherever low land is within a swell of the sea, and the depth test drew
     streaks of water over Flanders. The sea leaves every pixel whose ground is land (SEA_FRAG, uHasDepth 2); the land
     leaves the rest, but for what its own chord stands over the water there (a headland's front wall). */
  float eF = shoreElevF(vLL);
  if (eF <= 0.0 && vE < 2.0) discard;
'''+src(n)[b:]
rep(n,"  float e0 = max(vE, 0.0);","  float e0 = max(max(vE, eF), 0.0);")
rep(n,"smoothstep(-1.5, 0.8, vE));","smoothstep(-1.5, 0.8, e0));")
# 4. JS
n='battle'
rep(n,"uWave: { value: SHIPS_SEA.seaWaveUniform() } },\n  }));\n  BT.sea.rotation","uWave: { value: SHIPS_SEA.seaWaveUniform() },\n                uDepth: { value: null }, uAnchor: { value: new THREE.Vector2() }, uSeaLevel: { value: 0 },   // r396: the sea ends where the shore's raster is land\n                uHasDepth: { value: 0 }, uShoreB: { value: new THREE.Vector4() } },\n  }));\n  BT.sea.rotation")
rep(n,"  if (BT.land) BT.land.material.uniforms.uDay.value.set(BT.dayLonR, BT.dayLatR);","  if (BT.land) BT.land.material.uniforms.uDay.value.set(BT.dayLonR, BT.dayLatR);\n  BT.sea.material.uniforms.uAnchor.value.set(BT.dayLonR, BT.dayLatR);")
rep(n,"  if (BT.land) BT.land.visible = false;\n  if (!sh)","  if (BT.land) BT.land.visible = false;\n  if (BT.sea) BT.sea.material.uniforms.uHasDepth.value = 0;\n  if (!sh)")
rep(n,"      U.uDay.value.set(BT.dayLonR, BT.dayLatR);\n","      U.uDay.value.set(BT.dayLonR, BT.dayLatR);\n      const US = BT.sea.material.uniforms;\n      US.uDepth.value = tex; US.uShoreB.value.copy(U.uB.value); US.uAnchor.value.copy(U.uDay.value); US.uHasDepth.value = 2;\n")
rep(n,"  BT.sea.material.uniforms.uWind.value = 2.5 + d.f * 1.9;","  BT.sea.material.uniforms.uWind.value = BT.tws;      // r396: the wind the ships sail in; it was 2.5 + 1.9 F, half a force more in a fresh breeze")
rep(n,"  BT.scene.add(BT.sea);\n","""  BT.scene.add(BT.sea);
  /* r396: the whole of the water once more, behind the land and writing no depth. Where the sea stops at the shore's raster and
     the land stands a metre above or below it, a sight line passes between the two, and what it finds is water. */
  BT.seaBack = new THREE.Mesh(BT.sea.geometry, new THREE.ShaderMaterial({ vertexShader: SEA_VERT, fragmentShader: SEA_FRAG,
    depthWrite: false, uniforms: { ...BT.sea.material.uniforms, uHasDepth: { value: 0 } } }));
  BT.seaBack.rotation.x = -Math.PI / 2; BT.seaBack.frustumCulled = false; BT.seaBack.renderOrder = -500; BT.seaBack.visible = false;
  BT.scene.add(BT.seaBack);
""")
rep(n,"  BT.sea.position.set(BT.cam.position.x, 0, BT.cam.position.z);","  BT.sea.position.set(BT.cam.position.x, 0, BT.cam.position.z);\n  BT.seaBack.position.copy(BT.sea.position); BT.seaBack.visible = BT.sea.material.uniforms.uHasDepth.value > 1.5;")
rep(n,"      const px = cx.getImageData(0, 0, cv.width, cv.height).data;\n","      const im = cx.getImageData(0, 0, cv.width, cv.height), px = im.data;\n")
rep(n,"      BT.shoreGrid = G; BT.shoreW","""      if (closeBasins(G, cv.width, cv.height, battle, sh, px)) cx.putImageData(im, 0, 0);
      BT.shoreGrid = G; BT.shoreW""")
rep(n,"/* ── the shore: a battle that carries a DEM","""/* r396: GROUND BELOW SEA LEVEL IS NOT SEA UNLESS THE SEA REACHES IT. The elevation says nothing of water: the polders behind
   Dunkirk lie under sea level and are dry, and were drawn as lakes of open sea with a swell on them. The sea is what is joined to
   the patch's edge or to a fleet's own station by cells at or under 0; the rest is raised to 0.3 m, in the grid the ships ground
   on and in the pixels the shaders read. Returns how many cells it raised. */
function closeBasins(G, W, H, battle, sh, px) {
  const seen = new Uint8Array(G.length), q = [];
  const put = i => { if (!seen[i] && G[i] <= 0) { seen[i] = 1; q.push(i); } };
  for (let x = 0; x < W; x++) { put(x); put((H - 1) * W + x); }
  for (let y = 0; y < H; y++) { put(y * W); put(y * W + W - 1); }
  for (const d of battle.campaign || []) for (const [lo, la] of [[d.lon, d.lat], [d.elon, d.elat]]) {
    const x = Math.floor((lo - sh.lon0) / (sh.lon1 - sh.lon0) * W), y = Math.floor((sh.lat1 - la) / (sh.lat1 - sh.lat0) * H);
    if (x >= 0 && x < W && y >= 0 && y < H) put(y * W + x);
  }
  while (q.length) { const i = q.pop(), x = i % W;
    if (x > 0) put(i - 1); if (x < W - 1) put(i + 1); if (i >= W) put(i - W); if (i < G.length - W) put(i + W); }
  const v = Math.round((0.3 + 11000) / 20000 * 65535); let n = 0;
  for (let i = 0; i < G.length; i++) if (G[i] <= 0 && !seen[i]) { G[i] = 0.3; px[i * 4] = v >> 8; px[i * 4 + 1] = v & 255; n++; }
  return n;
}

/* ── the shore: a battle that carries a DEM""")
rep(n,"window.SHIPS_BT = { btOpen,","window.SHIPS_BT = { closeBasins, btOpen,")
n='hull'
rep(n,"window.SHIPS_HULL = { setLight,","window.SHIPS_HULL = { ShipMaterial, setLight,")
n='passage'
rep(n,"PSG.sea = new THREE.Mesh(g, new THREE.ShaderMaterial({","PSG.sea = new THREE.Mesh(g, new window.SHIPS_HULL.ShipMaterial({")
n='shipwright'
rep(n,"const gm = new THREE.Mesh(gg, new THREE.ShaderMaterial({","const gm = new THREE.Mesh(gg, new window.SHIPS_HULL.ShipMaterial({")
rep(n,"  gm.frustumCulled = false;      /*","  gm.receiveShadow = true;       // r396: the ship's shadow lies on the water\n  gm.frustumCulled = false;      /*")
# 5. the deck's seams
n='DECK_VERT.vert.glsl'
rep(n,"varying vec3 vLo;","varying vec3 vLo; varying vec3 vEo;   // vEo: the eye from this point, hull space (r396)")
rep(n,"  vec4 wp = modelMatrix*vec4(position,1.0); vP=wp.xyz;","  vec4 wp = modelMatrix*vec4(position,1.0); vP=wp.xyz;\n  vec3 ev = cameraPosition - vP; vEo = vec3(dot(mv[0], ev), dot(mv[1], ev), dot(mv[2], ev));")
n='DECK_FRAG.frag.glsl'
rep(n,"varying vec3 vLo;","varying vec3 vLo; varying vec3 vEo;")
rep(n,"void main(){",'''/* r396: the share of the pixel that a line of half-width hw covers, its middle d away, on a pixel f across; lines recur
   every pitch metres, and a pixel that wide holds just their mean. A seam narrower than a pixel is then a faint even line at any
   range. Until r396 it was a 10 mm line read at one point of the pixel and faded out between 4 and 2 pixels a PLANK,
   with the footprint taken square on: from above, the caulking of every laid deck stood as rows of black dots. */
float lineCov(float d, float hw, float f, float pitch) {
  f = clamp(f, 0.002, pitch);
  float c = clamp((min(d + 0.5 * f, hw) - max(d - 0.5 * f, -hw)) / f, 0.0, 1.0);
  float e = pitch - d;                             // the next line, where the pixel reaches it
  return min(1.0, c + clamp((min(e + 0.5 * f, hw) - max(e - 0.5 * f, -hw)) / f, 0.0, 1.0));
}

void main(){''')
rep(n,"    float seam = smoothstep(0.004, 0.011, dSeam);\n    float butt = smoothstep(0.005, 0.013, dButt);\n",'''    /* the pixel on the deck: mpp across the line of sight, mpp / sin(elevation) along it */
    vec3 ev = normalize(vEo); float sy = max(abs(ev.y), 0.03), hl = max(length(ev.xz), 1e-4);
    float st = mpp / sy, cx = abs(ev.x) / hl, cz = abs(ev.z) / hl;
    vec2 foot = vec2(sqrt(st * st * cx * cx + mpp * mpp * cz * cz), sqrt(st * st * cz * cz + mpp * mpp * cx * cx));
    float fA = mix(foot.y, foot.x, uPlankRun), fL = mix(foot.x, foot.y, uPlankRun);
    float seam = 1.0 - lineCov(dSeam, 0.0075, 1.3 * fA, uPlankW);
    float butt = 1.0 - lineCov(dButt, 0.0090, 1.3 * fL, uButtL);
''')
rep(n,"    float plankPx = uPlankW / max(mpp, 1e-5);","    float plankPx = uPlankW / max(fA, 1e-5);")
rep(n,"    seam = mix(1.0, seam, res);\n    butt = mix(1.0, butt, res);\n","")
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
for k,v in F.items():
    p=R+('web/shaders/'+k if k.endswith('.glsl') else 'web/js/'+k+'.js'); open(p,'w').write(v)
print(sorted(F))
