# r395_edit.py: re-runnable from the saved HEAD files; every replacement asserted
import re
R='/Users/augustgweon/Ships/'; S=R+'build/staging/r395/'; W=R+'web/'
rd=lambda p: open(p).read()
def rep(t,a,b,n=1):
    assert t.count(a)==n, (t.count(a), n, a[:90]); return t.replace(a,b)
H=S+'shaders.head/'; O=W+'shaders/'
t=rd(H+'LIGHT.chunk.glsl')
t+='''/* ── WHAT STANDS BETWEEN A POINT AND THE SUN (round 395). The scene's own light draws a depth map of the ship, and
   three.js hands it to every ship material (ShipMaterial in hull.js sets lights: true). Until r395 the map fell on
   the masts, rails and fittings and on nothing else. The point is lifted off its surface toward the sun, on the
   side the sun is on, so a sail does not shade itself from either side; nine texels are read about it, with the
   edge ones weighed by where the point stands in its texel. A scene with no map, or a point off it, is in the sun. */
#ifdef USE_SHADOWMAP
uniform bool receiveShadow;
uniform sampler2D directionalShadowMap[NUM_DIR_LIGHT_SHADOWS];
uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS];
struct DirectionalLightShadow { float shadowBias; float shadowNormalBias; float shadowRadius; vec2 shadowMapSize; };
uniform DirectionalLightShadow directionalLightShadows[NUM_DIR_LIGHT_SHADOWS];
float depthAt(vec2 uv) { return dot(texture2D(directionalShadowMap[0], uv), (255.0 / 256.0) / vec4(16777216.0, 65536.0, 256.0, 1.0)); }
float shadowOn(vec3 P, vec3 N) {
  if (!receiveShadow) return 1.0;
  vec3 A = dot(N, uSun) < 0.0 ? -N : N;
  vec4 c = directionalShadowMatrix[0] * vec4(P + A * directionalLightShadows[0].shadowNormalBias, 1.0);
  c.xyz /= c.w; c.z += directionalLightShadows[0].shadowBias;
  if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0 || c.z > 1.0 || c.z < 0.0) return 1.0;
  vec2 sz = directionalLightShadows[0].shadowMapSize, t = c.xy * sz - 0.5, i = floor(t), f = t - i;
  float s = 0.0;
  for (int y = -1; y <= 2; y++) for (int x = -1; x <= 2; x++) {
    vec2 o = vec2(float(x), float(y));
    float wx = x == -1 ? 1.0 - f.x : (x == 2 ? f.x : 1.0), wy = y == -1 ? 1.0 - f.y : (y == 2 ? f.y : 1.0);
    s += wx * wy * step(c.z, depthAt((i + o + 0.5) / sz));
  }
  return s / 9.0;
}
#else
float shadowOn(vec3 P, vec3 N) { return 1.0; }
#endif
'''
open(O+'LIGHT.chunk.glsl','w').write(t)
t=rd(H+'HULL_FRAG.frag.glsl')
t=rep(t,'  float lam = sunOn(N) * uLightK.x;\n  vec3 lit = shipLit(col, N, 1.0, 1.0);','  float sunVis = shadowOn(vP, N);                // r395: what stands between this point and the sun\n  float lam = sunOn(N) * uLightK.x * sunVis;\n  vec3 lit = shipLit(col, N, sunVis, 1.0);')
open(O+'HULL_FRAG.frag.glsl','w').write(t)
t=rd(H+'STEEL_FRAG.frag.glsl')
t=rep(t,'  float lam = sunOn(N) * uLightK.x;\n  vec3 lit = shipLit(uCol, N, 1.0, 1.0);','  float sunVis = shadowOn(vP, N);                // r395\n  float lam = sunOn(N) * uLightK.x * sunVis;\n  vec3 lit = shipLit(uCol, N, sunVis, 1.0);')
open(O+'STEEL_FRAG.frag.glsl','w').write(t)
t=rd(H+'DECK_FRAG.frag.glsl')
t=rep(t,'float sunVis = cvis.x, skyVis = cvis.y;','float sunVis = min(cvis.x, shadowOn(vP, N)), skyVis = cvis.y;   // r395: the cast shadow; under a cover the two say the same thing')
open(O+'DECK_FRAG.frag.glsl','w').write(t)
t=rd(H+'SAIL_VERT.vert.glsl')
t=rep(t,'varying vec2 vUv; varying vec3 vN;','varying vec2 vUv; varying vec3 vN; varying vec3 vP;')
t=rep(t,'vN=normalize','vP=(modelMatrix*vec4(position,1.0)).xyz; vN=normalize')
open(O+'SAIL_VERT.vert.glsl','w').write(t)
t=rd(H+'SAIL_FRAG.frag.glsl')
t=rep(t,'varying vec2 vUv; varying vec3 vN;','varying vec2 vUv; varying vec3 vN; varying vec3 vP;')
t=rep(t,'  float E0 = SUN_K * uLightK.x * sunOn(N)  +','  float sunVis = shadowOn(vP, N);   // r395: a shadow on the sunward face shows through as one\n  float E0 = SUN_K * uLightK.x * sunOn(N) * sunVis +')
t=rep(t,'SUN_K * uLightK.x * sunOn(-N) +','SUN_K * uLightK.x * sunOn(-N) * sunVis +')
open(O+'SAIL_FRAG.frag.glsl','w').write(t)

# ── hull.js
h=rd(S+'hull.head.js'); n=0
lines=h.split('\n')
for k,l in enumerate(lines):
    if '...SHIP_LIGHT' in l and not l.strip().startswith('*'):
        for j in range(k,k-5,-1):
            if 'new THREE.ShaderMaterial({' in lines[j]:
                lines[j]=lines[j].replace('new THREE.ShaderMaterial({','new ShipMaterial({'); n+=1; break
        else: raise SystemExit('no material above line %d'%(k+1))
h='\n'.join(lines); print('materials', n, 'spreads', h.count('...SHIP_LIGHT'))
assert n==h.count('...SHIP_LIGHT')
h=rep(h,'    ? new THREE.ShaderMaterial({ vertexShader: HULL_VERT,','    ? new ShipMaterial({ vertexShader: HULL_VERT,')   # the planked barricades copy the shell's uniforms; A-SHADOW found them
h=rep(h,"const SAIL_VERT = SHADERS['SAIL_VERT.vert'];",'''/* ── EVERY SHADER OF THE SHIP STANDS IN THE SCENE'S SHADOWS (round 395) ────────────────────────
 * three.js hands a ShaderMaterial the light's shadow map when it says lights: true and carries the light
 * uniforms. Each material has its own set of those, because the renderer points them at the scene it draws
 * in; SHIP_LIGHT's three stay shared. castShadows marks a built ship: every part that is drawn throws a
 * shadow and takes one. A depth plug (colorWrite false) is not drawn and throws none; until r395 it threw
 * one over the floor of every open boat. fitSun lays a light's shadow map about one ship: r metres
 * each way of C, the light three r off along dir, and the lifts in texels of that map. */
class ShipMaterial extends THREE.ShaderMaterial {
  constructor(p) { super(p); this.lights = true;
    const U = THREE.UniformsUtils.clone(THREE.UniformsLib.lights);
    for (const k in U) if (!this.uniforms[k]) this.uniforms[k] = U[k]; }
}
function castShadows(obj) {
  obj.traverse(o => { if (o.isMesh) { o.castShadow = ![].concat(o.material).some(m => m && m.colorWrite === false); o.receiveShadow = true; } });
}
function fitSun(light, dir, C, r) {
  const c = light.shadow.camera;
  if (c.right !== r) { c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = r; c.far = r * 5; c.updateProjectionMatrix(); }
  light.position.copy(dir).normalize().multiplyScalar(r * 3).add(C);
  light.target.position.copy(C); light.target.updateMatrixWorld();
  light.shadow.bias = -0.0011;                                     // four and a half texels of depth
  light.shadow.normalBias = 2.5 * 2 * r / light.shadow.mapSize.x;  // two and a half texels off the surface
}
const SAIL_VERT = SHADERS['SAIL_VERT.vert'];''')
h=rep(h,'window.SHIPS_HULL = { setLight, SHIP_LIGHT,','window.SHIPS_HULL = { setLight, SHIP_LIGHT, castShadows, fitSun,')
open(W+'js/hull.js','w').write(h)

# ── passage.js
p=rd(S+'passage.head.js')
p,k=re.subn(r"(\w+)\.traverse\(o => \{ if \(o\.isMesh\) \{ o\.castShadow = true; o\.receiveShadow = true; \} \}\);",r"window.SHIPS_HULL.castShadows(\1);",p); assert k==4,k
p=rep(p,'''  PSG.sun.shadow.bias = -0.0016;
  PSG.sun.shadow.normalBias = 0.6;
''','')
p=rep(p,'''  PSG.sun.intensity = lsun.y < 0.06 ? 0.30 : 3.0 * Math.min(1, 0.35 + lsun.y * 1.5);
''','''  /* r395: the night's key is lifted to a grazing angle here as it is in psgStep; below the horizon it lit her
     from under the water */
  if (lsun.y < 0.06) PSG.sun.position.set(lsun.x, 0.10, lsun.z).normalize().multiplyScalar(hor);
  PSG.sun.intensity = lsun.y < 0.06 ? 0.30 : 3.0 * Math.min(1, 0.35 + lsun.y * 1.5);
''')
p=rep(p,'function psgClearShip() {','''/* ── HER SHADOW (round 395) ───────────────────────────────────────────────────────────────
 * The near field's sun was given a shadow map when this scene was written, and the map was never drawn: the
 * Sea's renderer had shadows off, and the light's shadow camera kept three.js's ten-metre box a hundred
 * kilometres from the ship. The map is laid about the ship the viewer is with, or the nearest one there is. */
function psgShadow() {
  let h = PSG.ship, best = Infinity;
  if (!h && PSG.fleetPool) for (const e of PSG.fleetPool.values()) {
    if (!e.holder.visible) continue;
    const d = e.holder.position.distanceTo(PSG.cam.position);
    if (d < best) { best = d; h = e.holder; }
  }
  if (!h || !h.children[0]) return false;
  h.updateMatrixWorld(true);
  const U = h.children[0].userData, C = h.getWorldPosition(new THREE.Vector3());
  if (!h.userData.reach) { const b = new THREE.Box3().setFromObject(h), s = b.getSize(new THREE.Vector3()); h.userData.reach = Math.hypot(s.x, s.z); h.userData.top = s.y; }
  C.y += (U.rigTop || h.userData.top) * 0.3;
  window.SHIPS_HULL.fitSun(PSG.sun, PSG.sun.position.clone().sub(PSG.sun.target.position), C,
    Math.max(h.userData.reach, U.rigTop || h.userData.top) * 0.85 * (h.userData.reach > 2 * (U.rigTop || 0) ? 0.75 : 1));
  return true;
}

function psgClearShip() {''')
m=re.search(r'window\.SHIPS_PSG = \{',p); assert m
p=p.replace('window.SHIPS_PSG = {','window.SHIPS_PSG = { psgShadow,',1)
# one radius rule for both scenes
p=rep(p,'''    Math.max(h.userData.reach, U.rigTop || h.userData.top) * 0.85 * (h.userData.reach > 2 * (U.rigTop || 0) ? 0.75 : 1));''','''    Math.max(h.userData.reach, U.rigTop || h.userData.top) * 0.60);''')
open(W+'js/passage.js','w').write(p)

# ── app.js
a=rd(S+'app.head.js')
a=rep(a,"  renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: false });","  renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: false });\n  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;   // r395: the near field's sun casts; the globe's does not")
a=rep(a,"setLight(NP.sun.position, null,","setLight(NP.sun.position.clone().sub(NP.sun.target.position), null,")
a=rep(a,"    nearLight();\n    renderer.autoClear = false;","    window.SHIPS_PSG.psgShadow();                      // r395: the sun's map, about the ship the viewer is with\n    renderer.shadowMap.autoUpdate = false;             // drawn once, for the pass that shows her\n    nearLight();\n    renderer.autoClear = false;")
a=rep(a,"    nearLight();\n    renderer.render(NP.scene, NP.cam);                 // 3.","    nearLight();\n    renderer.shadowMap.needsUpdate = true;\n    renderer.render(NP.scene, NP.cam);                 // 3.")
a=rep(a,"    NP.sky.visible = true;\n    renderer.autoClear = true;","    NP.sky.visible = true;\n    renderer.autoClear = true;\n    renderer.shadowMap.autoUpdate = true;")
open(W+'js/app.js','w').write(a)

# ── shipwright.js
s=rd(S+'shipwright.head.js')
s,k=re.subn(r"(SW\.ship)\.traverse\(o => \{ if \(o\.isMesh\) \{ o\.castShadow = true; o\.receiveShadow = true; \} \}\);",r"window.SHIPS_HULL.castShadows(\1);",s); assert k==2,k
s=rep(s,'''  key.shadow.bias = -0.0012;
  key.shadow.normalBias = 0.35;
''','')
s=rep(s,'''    const sc = SW.key.shadow.camera;
    sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r;
    sc.near = 1; sc.far = r * 6;
    SW.key.position.set(entry.x + r * 1.1, r * 1.6, r * 0.9);
    SW.key.target.position.set(entry.x, U.rigTop * 0.3, 0);
    SW.scene.add(SW.key.target);
    sc.updateProjectionMatrix();
''','''    SW.scene.add(SW.key.target);
    /* r395: the key stands along the sky's own sun; it was 5.8 degrees off it */
    window.SHIPS_HULL.fitSun(SW.key, SW.sky.material.uniforms.uSun.value, new THREE.Vector3(entry.x, U.rigTop * 0.3, 0), r);
''')
open(W+'js/shipwright.js','w').write(s)

# ── battle.js: the Action's sky is the sky the other scenes have (r394's item 4)
b=rd(S+'battle.head.js')
i=b.index("  const HORIZON = 0xa9bcc6;"); j=b.index("  BT.sky = sky;")
b=b[:i]+'''  /* r395: the dome's colours were written to the screen undecoded, as linear light, so a 0x4d6f8c zenith
     came out 0x132843 and the whole sky stood as a slate over a daylit sea. It is now the sky the Shipwright
     and the close-up have, under this scene's own sun, and the fog is that sky's horizon. */
  const HORIZON = 0xe1ecf7;
  BT.scene.fog = new THREE.FogExp2(HORIZON, 0.00042);
  BT.scene.background = new THREE.Color(HORIZON);
  const SUN = new THREE.Vector3(0.5, 0.72, 0.42).normalize();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(40000, 32, 20),
    new THREE.ShaderMaterial({
      vertexShader: SHADERS['SKY_VERT.vert'], fragmentShader: SHADERS['SKY_FRAG.frag'],
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
      uniforms: { uSun: { value: SUN }, uTime: { value: 0 } } }));
  sky.frustumCulled = false; sky.renderOrder = -1000;
'''+b[j:]
b=rep(b,"sun.position.set(400, 620, 300);","sun.position.copy(SUN).multiplyScalar(800);   // one sun for the sky, the sea, the fittings and the ships")
open(W+'js/battle.js','w').write(b)
# the Action's sea is the disc the other two scenes have; its 4.2 km square stood with a corner on the horizon
b=rep(b,"new THREE.Mesh(new THREE.PlaneGeometry(4200, 4200, 256, 256), new","new THREE.Mesh(window.SHIPS_PSG.radialDisc(40, 26000, 260, 256, 6371000), new")
b=rep(b,"     about where the crests are. */","     about where the crests are.\n     r395: under a clear sky the haze did not close the view, and the square's corner stood on the horizon. The\n     sea is now the disc the Shipwright and the close-up have, 40 m to 26 km, as many vertices as the square. */")
b=rep(b,"  BT.sea.rotation.x = -Math.PI / 2;","  BT.sea.rotation.x = -Math.PI / 2; BT.sea.frustumCulled = false;")
open(W+'js/battle.js','w').write(b)
a="  BT.sky.position.set(BT.cam.position.x, 0, BT.cam.position.z);"
b=rep(b,a,'''  /* r395: at a near plane of 0.5 m the depth buffer resolves 12 m at ten kilometres, and a low shore and the
     water before it fought. Nothing of a fleet stands 60 m over the water, so the near plane goes out with the height. */
  const nearM = Math.max(0.5, Math.min(120, (BT.cam.position.y - 60) * 0.25));
  if (Math.abs(nearM - BT.cam.near) > 0.02 * BT.cam.near) { BT.cam.near = nearM; BT.cam.updateProjectionMatrix(); }
'''+a)
open(W+'js/battle.js','w').write(b)
