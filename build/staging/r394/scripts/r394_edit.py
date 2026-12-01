# r394_edit.py: re-runnable from the saved HEAD files; every replacement asserted
import re, shutil
R='/Users/augustgweon/Ships/'; S=R+'build/staging/r394/'; W=R+'web/'
def rd(p): return open(p).read()
def rep(t,a,b,n=1):
    assert t.count(a)==n, (t.count(a), n, a[:90]); return t.replace(a,b)
# ── shaders
H=S+'shaders.head/'; O=W+'shaders/'
open(O+'LIGHT.chunk.glsl','w').write('''/* ── THE SUN A SHIP IS LIT BY (round 394). Every shader of the ship is lit in the WORLD's frame: uSun is the
   direction to the scene's own sun, uUp the direction of the sky (the radial up on the globe), uLightK the
   strength of the sun and of the sky, 1 by day. One object in hull.js (SHIP_LIGHT) holds the three, and each
   scene writes it before it draws. Until r394 the normal was in the EYE's frame and the sun a constant, so
   the light stood over the viewer's right shoulder from every bearing and no hull or sail had a shadowed
   side. Include after the precision statement. */
uniform vec3 uSun, uUp; uniform vec2 uLightK;
const float SUN_K = 0.80, SKY_K = 0.40;   // class: a hazed sky gives about half of what the sun gives a level surface
float sunOn(vec3 N) { return max(dot(N, uSun), 0.0); }
float skyOn(vec3 N) { return 0.5 + 0.5 * dot(N, uUp); }
/* opaque paint, wood or plank: sun, sky, and the water's bounce on what faces down */
vec3 shipLit(vec3 col, vec3 N, float sunVis, float skyVis) {
  float bounce = max(0.0, -dot(N, uUp)) * 0.30 * uLightK.x;
  return col * (SKY_K * uLightK.y * skyOn(N) * skyVis + SUN_K * uLightK.x * sunOn(N) * sunVis)
       + col * bounce * vec3(0.34, 0.52, 0.62);
}
''')
WN='normalize((vec4(normalMatrix*normal, 0.0)*viewMatrix).xyz)'   # view rotation, transposed: eye back to world
for f in ('HULL_VERT','STEEL_VERT','SAIL_VERT'):
    open(O+f+'.vert.glsl','w').write('/* vN is in the WORLD frame (r394): the view rotation, transposed, takes the eye-frame normal back */\n'+rep(rd(H+f+'.vert.glsl'),'vN=normalize(normalMatrix*normal);','vN='+WN+';'))
t=rd(H+'DECK_VERT.vert.glsl')
t=rep(t,'vN=normalize(normalMatrix*normal);','vN='+WN+';')
t=rep(t,'''uSun is a view-space
   direction (it is lit against normalMatrix's normal), so the model-view rotation takes it back. */''','''uSun is a world
   direction (r394), so the model rotation, transposed, takes it there. */''')
t=rep(t,'mat3 mv = mat3(modelViewMatrix);','mat3 mv = mat3(modelMatrix);')
open(O+'DECK_VERT.vert.glsl','w').write(t)
t=rd(H+'HULL_FRAG.frag.glsl')
t=rep(t,'uniform vec3 uSun, uCam;','#include "LIGHT.chunk.glsl"')
t=rep(t,'normalize(uCam - vP)','normalize(cameraPosition - vP)'); t=rep(t,'vec3 L = normalize(uSun);','vec3 L = uSun;')
t=rep(t,'''  float lam = max(dot(N, L), 0.0);
  float sky = 0.5 + 0.5 * N.y;
  float bounce = max(0.0, -N.y) * 0.30;
  vec3 lit = col * (0.24 * sky + 0.95 * lam) + col * bounce * vec3(0.34, 0.52, 0.62);
''','''  float lam = sunOn(N) * uLightK.x;
  vec3 lit = shipLit(col, N, 1.0, 1.0);
''')
open(O+'HULL_FRAG.frag.glsl','w').write(t)
t=rd(H+'STEEL_FRAG.frag.glsl')
t=rep(t,'uniform vec3 uSun, uCam, uCol;','uniform vec3 uCol;\n#include "LIGHT.chunk.glsl"')
t=rep(t,'''  vec3 V = normalize(uCam - vP);
  vec3 L = normalize(uSun);
  float lam = max(dot(N, L), 0.0);
  float sky = 0.5 + 0.5 * N.y;
  float bounce = max(0.0, -N.y) * 0.30;
  vec3 lit = uCol * (0.24 * sky + 0.95 * lam) + uCol * bounce * vec3(0.34, 0.52, 0.62);
''','''  if (!gl_FrontFacing) N = -N;                   // r394: the inside of a wall takes the light of its own facing, as the shell's does
  vec3 V = normalize(cameraPosition - vP);
  vec3 L = uSun;
  float lam = sunOn(N) * uLightK.x;
  vec3 lit = shipLit(uCol, N, 1.0, 1.0);
''')
t=rep(t,'sharing the hull material\'s own uSun/uCam uniform objects so it cannot drift.','the shared SHIP_LIGHT uniforms, so it cannot drift.')
open(O+'STEEL_FRAG.frag.glsl','w').write(t)
t=rd(H+'DECK_FRAG.frag.glsl')
t=rep(t,'uniform vec3 uSun, uCam, uCol;','uniform vec3 uCol;\n#include "LIGHT.chunk.glsl"')
t=rep(t,'''  vec3 V = normalize(uCam - vP);
  vec3 L = normalize(uSun);''','''  if (!gl_FrontFacing) N = -N;                   // r394: the underside of a deck is not lit by the sun over it
  vec3 V = normalize(cameraPosition - vP);
  vec3 L = uSun;''')
t=rep(t,'length(uCam - vP)','length(cameraPosition - vP)')
t=rep(t,'''  float lam = max(dot(N, L), 0.0) * sunVis;
  float sky = (0.5 + 0.5 * N.y) * max(skyVis, 0.08);
  float bounce = max(0.0, -N.y) * 0.30;
  vec3 lit = col * (0.24 * sky + 0.95 * lam) + col * bounce * vec3(0.34, 0.52, 0.62);
''','''  float lam = sunOn(N) * sunVis * uLightK.x;
  vec3 lit = shipLit(col, N, sunVis, max(skyVis, 0.08));
''')
t=rep(t,"sharing the hull\n   material's own uSun/uCam uniform objects so the deck","on the shared\n   SHIP_LIGHT uniforms so the deck")
open(O+'DECK_FRAG.frag.glsl','w').write(t)
t=rd(H+'SAIL_FRAG.frag.glsl')
t=rep(t,'uniform vec3 uSun;\n','#include "LIGHT.chunk.glsl"\n')
a=t.index('  /* ── CANVAS IS TRANSLUCENT'); b=t.index('  /* bolt-rope and tabling darken')
t=t[:a]+t[b:]
a=t.index('  /* ── LIGHTING CLOTH IS NOT'); b=t.index('  gl_FragColor')
t=t[:a]+'''  /* ── CLOTH IS LIT ON BOTH FACES AND SEEN FROM ONE (round 394) ──────────────────────
     The face the viewer sees sends back what falls on it, sun and sky; and a part of what falls on the
     OTHER face comes through, warmer, because the fibres pass long wavelengths further. So the lit side
     is the bright side, and the side away from the sun is dimmer and warm. SAIL_TAU is the light passed
     through as a fraction of the light sent back, a class figure. No specular: flax has no gloss.
     Until r394 the sun went with the camera and the transmitted term was larger than the reflected one, so
     a sail looked much the same from every bearing and was brighter from behind than from the sun's side. */
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  const float SAIL_TAU = 0.38;
  vec3 warm = vec3(1.06, 0.96, 0.80);                       // transmitted light runs amber
  float E0 = SUN_K * uLightK.x * sunOn(N)  + SKY_K * uLightK.y * skyOn(N);
  float E1 = SUN_K * uLightK.x * sunOn(-N) + SKY_K * uLightK.y * skyOn(-N);
  col = col * (E0 + warm * SAIL_TAU * E1);
'''+t[b:]
open(O+'SAIL_FRAG.frag.glsl','w').write(t)
# ── hull.js
t=rd(S+'hull.head.js')
t=rep(t,"uSun: { value: new THREE.Vector3(0.5, 0.72, 0.42).normalize() }","...SHIP_LIGHT",3)
t=rep(t,"uniforms: { uSun: hullMat.uniforms.uSun, uCam: hullMat.uniforms.uCam,","uniforms: { ...SHIP_LIGHT,",7)
t=rep(t,"      uSun: { value: sun }, uCam: { value: new THREE.Vector3() },\n","      ...SHIP_LIGHT,\n")
t=rep(t,"  const sun = new THREE.Vector3(0.5, 0.72, 0.42).normalize();\n","")
t=rep(t,"""    /* uSun is a view-space direction: the transpose of the view rotation takes it to world, then to hull */
    vec3 ws = vec3(dot(viewMatrix[0].xyz, uSun), dot(viewMatrix[1].xyz, uSun), dot(viewMatrix[2].xyz, uSun));
    vCovLo = normalize(mat3(uHullInv) * ws); }`);""","""    vCovLo = normalize(mat3(uHullInv) * uSun); }`);   // uSun is a world direction (r394)""")
t=rep(t,"cover-lit-r354","cover-lit-r394")
t=rep(t,"and the uniforms are the hull material's OWN uSun/uCam objects, so the wall cannot","and the uniforms are the shared SHIP_LIGHT, so the wall cannot")
t=rep(t,"on the hull material's uSun/uCam (the r102 lesson)","on the shared SHIP_LIGHT (the r102 lesson)")
t=rep(t,"sharing the hull material's OWN uSun/uCam uniform objects. */","on the shared SHIP_LIGHT uniforms. */")
t=rep(t," * hull material's uSun/uCam, the r102 lesson)"," * shared SHIP_LIGHT, the r102 lesson)")
t=rep(t,"const SAIL_VERT = SHADERS","""/* ── ONE SUN FOR EVERY SHADER OF THE SHIP, AND IT IS THE SCENE'S (round 394) ──────────
 * The shell, the plating, the decks and the sails are ShaderMaterials, so three.js does not light
 * them; these three uniforms do, and every such material in this file spreads the same three
 * objects. A scene calls setLight with the direction of its own directional light before it draws:
 * the Shipwright, the Action, the Yard, the globe, and the close-up's near field. clone() returns
 * the vector itself, because material.clone() clones a vector uniform and a copy would keep
 * the sun of the moment it was made. */
class SharedV3 extends THREE.Vector3 { clone() { return this; } }
class SharedV2 extends THREE.Vector2 { clone() { return this; } }
const SHIP_LIGHT = { uSun: { value: new SharedV3(0.5, 0.72, 0.42).normalize() }, uUp: { value: new SharedV3(0, 1, 0) },
                     uLightK: { value: new SharedV2(1, 1) } };
/* dir: toward the sun in the scene's world; up: toward the sky (the globe's is radial); sunK and skyK: 1 by day */
function setLight(dir, up, sunK, skyK) {
  SHIP_LIGHT.uSun.value.copy(dir).normalize();
  if (up) SHIP_LIGHT.uUp.value.copy(up).normalize(); else SHIP_LIGHT.uUp.value.set(0, 1, 0);
  SHIP_LIGHT.uLightK.value.set(sunK === undefined ? 1 : sunK, skyK === undefined ? 1 : skyK);
}
const SAIL_VERT = SHADERS""")
t=rep(t,"window.SHIPS_HULL = { spritOf,","window.SHIPS_HULL = { setLight, SHIP_LIGHT, spritOf,")
assert 'uCam' not in t, [l for l in t.split('\n') if 'uCam' in l]
open(W+'js/hull.js','w').write(t)
# ── the scenes
t=rd(S+'shipwright.head.js')
t=rep(t,"  const hm = SW.ship.userData.hullMat;\n  if (hm) hm.uniforms.uCam.value.copy(SW.cam.position);\n","")
t=rep(t,"  SW.renderer.render(SW.scene, SW.cam);","  window.SHIPS_HULL.setLight(SW.key.position.clone().sub(SW.key.target.position));   // r394: the ship's own shaders take the scene's key light\n  SW.renderer.render(SW.scene, SW.cam);")
open(W+'js/shipwright.js','w').write(t)
t=rd(S+'battle.head.js')
t=rep(t,"BT.ships = []; BT.mats = [];","BT.ships = [];")
t=rep(t,"""       inside the frame callback, took the whole render loop down with it. Meshes SHARE their
       material by reference, so the proto's real material is the one every clone draws with.
       Hold that, and never read a live reference back out of a clone's userData. */
    if (proto.userData.hullMat) BT.mats.push(proto.userData.hullMat);
""","""       inside the frame callback, took the whole render loop down with it. Meshes SHARE their
       material by reference, so the proto's real material is the one every clone draws with.
       Never read a live reference back out of a clone's userData. */
""")
t=rep(t,"  BT.mats.forEach(hm => hm.uniforms.uCam.value.copy(BT.cam.position));\n","")
t=rep(t,"  BT.scene.add(sun);\n","  BT.scene.add(sun); BT.sun = sun;\n")
t=rep(t,"  BT.renderer.render(BT.scene, BT.cam);","  window.SHIPS_HULL.setLight(BT.sun.position);   // r394\n  BT.renderer.render(BT.scene, BT.cam);")
open(W+'js/battle.js','w').write(t)
t=rd(S+'yard.head.js')
m=re.search(r"  const hm = YARD[^\n]*\n  if \(hm\) hm\.uniforms\.uCam[^\n]*\n",t) ; assert m, 'yard'
t=t.replace(m.group(0),'')
t=rep(t,"  YARD.scene.add(dir);\n","  YARD.scene.add(dir); YARD.sun = dir;\n")
t=rep(t,"  YARD.renderer.render(YARD.scene, YARD.cam);","  window.SHIPS_HULL.setLight(YARD.sun.position);   // r394\n  YARD.renderer.render(YARD.scene, YARD.cam);")
open(W+'js/yard.js','w').write(t)
t=rd(S+'app.head.js')
t=rep(t,"    const NP = window.SHIPS_PSG.PSG;\n    renderer.autoClear = false;","""    const NP = window.SHIPS_PSG.PSG;
    /* r394: two scenes, two frames of axes, one ship's light: each pass sets its own */
    const nearLight = () => window.SHIPS_HULL.setLight(NP.sun.position, null, NP.sun.intensity / 3.0, NP.hemi.intensity / 1.55);
    nearLight();
    renderer.autoClear = false;""")
t=rep(t,"""    renderer.clearDepth();
    renderer.render(scene, camera);                    // 2. the Earth, where it projects
""","""    renderer.clearDepth();
    globeLight();
    renderer.render(scene, camera);                    // 2. the Earth, where it projects
""")
t=rep(t,"""    renderer.clearDepth();
    renderer.render(NP.scene, NP.cam);                 // 3.""","""    renderer.clearDepth();
    nearLight();
    renderer.render(NP.scene, NP.cam);                 // 3.""")
t=rep(t,"""  } else {
    renderer.render(scene, camera);
  }
  armNext();""","""  } else {
    globeLight();
    renderer.render(scene, camera);
  }
  armNext();""")
t=rep(t,"let seaKey = null, seaSky = null;","""/* r394: the ship tokens' own shaders take the globe's sun, and the sky is radial: straight up from the sub-point */
function globeLight() { window.SHIPS_HULL.setLight(seaKey.position, camera.position, seaKey.intensity / 2.9, 1); }
let seaKey = null, seaSky = null;""")
open(W+'js/app.js','w').write(t)
