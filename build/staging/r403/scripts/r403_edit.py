import math
R='/Users/augustgweon/Ships/build/staging/r403/'; S=R+'proj/web/'
def edit(rel, reps):
    n=rel.split('/')[-1]; s=open(R+'head/'+n).read()
    for a,b in reps:
        assert s.count(a)==1,(n,s.count(a),a[:70]); s=s.replace(a,b)
    open(S+rel,'w').write(s)
edit('shaders/ATMO.chunk.glsl',[("/* and the air between the eye",
"""/* r403: THE SUN'S COLOUR IS ITS PATH THROUGH THE AIR. The air mass at a height (its sine) is Kasten and Young's (1989); SUN_TAU is the
   optical depth of one air mass in red, green and blue (r401's figures, class). sunTint is the colour alone, of luminance 1: how much
   light there is belongs to the rig. It is white from 46 degrees up, where the scene's colours were set. dusk goes out as the sun
   sinks 12 degrees under the horizon. passage.js has the same law for the lamps (sunTint, A-SUNTINT compares them). */
const vec3 SUN_TAU = vec3(0.10, 0.15, 0.24);
float airMass(float h){ return 1.0 / (h + 0.50572 * pow(degrees(asin(h)) + 6.07995, -1.6364)); }
vec3 sunTint(float h){ vec3 T = exp(-SUN_TAU * max(airMass(clamp(h, 0.04, 1.0)) - 1.387, 0.0)); return T / dot(T, vec3(0.2126, 0.7152, 0.0722)); }
float dusk(float h){ return smoothstep(-0.208, 0.0, h); }
/* the sky with that sun in it: the low sky is lit by the reddened beam, most of all under the sun, and the sky overhead by the blue */
vec3 skyLit(float h, float cosA, vec3 L){
  float low = 1.0 - pow(clamp(h, 0.0, 1.0), 0.42), toward = 0.5 + 0.5 * cosA;
  return skyClear(h) * mix(vec3(1.0), sunTint(L.y), low * (0.18 + 0.62 * toward * toward) * dusk(L.y));
}
/* and the air between the eye""")])
edit('shaders/LIGHT.chunk.glsl',[
("uniform vec3 uSun, uUp; uniform vec2 uLightK;","uniform vec3 uSun, uUp, uSunC; uniform vec2 uLightK;   // uSunC: the sun's colour at its height (r403)"),
("SKY_K * uLightK.y * skyOn(N) * skyVis + SUN_K * uLightK.x * sunOn(N) * sunVis)","SKY_K * uLightK.y * skyOn(N) * skyVis + SUN_K * uLightK.x * sunOn(N) * sunVis * uSunC)")])
for n in ('HULL','DECK','STEEL'):
    edit(f'shaders/{n}_FRAG.frag.glsl',[("lit += vec3(1.0, 0.97, 0.90) * spec * lam;","lit += vec3(1.0, 0.97, 0.90) * uSunC * spec * lam;")])
edit('shaders/SAIL_FRAG.frag.glsl',[
("float E0 = SUN_K * uLightK.x * sunOn(N) * sunVis +","vec3 E0 = SUN_K * uLightK.x * sunOn(N) * sunVis * uSunC +"),
("float E1 = SUN_K * uLightK.x * sunOn(-N) * sunVis +","vec3 E1 = SUN_K * uLightK.x * sunOn(-N) * sunVis * uSunC +")])
edit('shaders/SKY_FRAG.frag.glsl',[
("  vec3 col = skyClear(h);\n\n  vec3 L = normalize(uSun);\n  float cosA = dot(D, L);\n",
 "  vec3 L = normalize(uSun);\n  float cosA = dot(D, L);\n  vec3 tint = mix(vec3(1.0), sunTint(L.y), dusk(L.y));   // r403: and the beam as strong as the rig has it\n  float beam = dusk(L.y) * min(1.0, 0.35 + 1.5 * max(L.y, 0.0));\n  vec3 col = skyLit(h, cosA, L);\n"),
("col += vec3(1.0, 0.94, 0.82) * pow(max(cosA, 0.0), 7.0) * 0.34;","col += vec3(1.0, 0.94, 0.82) * tint * pow(max(cosA, 0.0), 7.0) * 0.34 * beam;"),
("col += vec3(1.0, 0.97, 0.90) * pow(max(cosA, 0.0), 220.0) * 1.1;","col += vec3(1.0, 0.97, 0.90) * tint * pow(max(cosA, 0.0), 220.0) * 1.1 * beam;"),
("  /* ── FAIR-WEATHER CUMULUS","  /* r403: the disc itself, 0.53 degrees across; the clouds stand in front of it */\n  col += 3.0 * tint * beam * (1.0 - smoothstep(0.0042, 0.0051, length(D - L)));\n\n  /* ── FAIR-WEATHER CUMULUS"),
("  gl_FragColor = vec4(pow(clamp(col, 0.0, 1.6), vec3(0.4545)), 1.0);","  /* r403: what is brighter than white keeps its colour before it whitens; clipped channel by channel, a sunset was yellow-green */\n  float m = max(col.r, max(col.g, col.b));\n  if (m > 1.0) col = mix(col / m, vec3(1.0), 1.0 - exp(mix(-1.3, -3.0, smoothstep(0.0, 0.20, L.y)) * (m - 1.0)));\n  gl_FragColor = vec4(pow(clamp(col, 0.0, 1.6), vec3(0.4545)), 1.0);"),
("vec3(1.0, 0.99, 0.96), lit);","vec3(1.0, 0.99, 0.96) * tint, lit);")])
edit('shaders/SEA_FRAG.frag.glsl',[
("vec3 sky = skyClear(sqrt(R.y * R.y + 2.0 * s2));","vec3 sky = skyLit(sqrt(R.y * R.y + 2.0 * s2), dot(R, L), L);"),
("col += 3.0 * exp(-vec3(0.10, 0.15, 0.24) / max(L.y, 0.04))","col += 3.0 * exp(-SUN_TAU * airMass(max(L.y, 0.04)))"),
("col = mix(col, skyClear(0.0), haze(dist));","col = mix(col, skyLit(0.0, dot(-V, L), L), haze(dist));")])
edit('shaders/LAND_FRAG.frag.glsl',[
("""K = L.y < 0.06 ? normalize(vec3(L.x, 0.10, L.z)) : L;
  float lam = max(dot(nrm, K), 0.0) * min(1.0, 0.35 + 1.5 * max(L.y, 0.0));
  col *= 0.80 * lam * vec3(1.06, 1.0, 0.90)""",
"""K = normalize(vec3(L.x, max(L.y, 0.06 + 0.04 * moonlit(L.y)), L.z));
  float lam = max(dot(nrm, K), 0.0) * min(1.0, 0.35 + 1.5 * max(L.y, 0.0));
  col *= 0.80 * lam * vec3(1.06, 1.0, 0.90) * mix(sunTint(L.y), vec3(1.0), moonlit(L.y))"""),
("skyClear(0.0) * atmoBright(uSun), haze(dist))","skyLit(0.0, dot(normalize(vP - uCam), L), L) * atmoBright(uSun), haze(dist))")])
# the lift and the colour: one law in GLSL (the land) and in JS (the lamps). The land's strength needs no moon: atmoBright dims it
s=open(S+'shaders/ATMO.chunk.glsl').read()
a="/* the sky with that sun in it"
assert s.count(a)==1
s=s.replace(a,"""/* how far the moon has taken the sun's place as the key light. Until r403 the sun was put out in one step at 3.4 degrees. */
float moonlit(float h){ return 1.0 - smoothstep(-0.02, 0.06, h); }
"""+a); open(S+'shaders/ATMO.chunk.glsl','w').write(s)
edit('js/hull.js',[
("uLightK: { value: new SharedV2(1, 1) } };","uLightK: { value: new SharedV2(1, 1) }, uSunC: { value: new SharedV3(1, 1, 1) } };"),
("function setLight(dir, up, sunK, skyK) {","function setLight(dir, up, sunK, skyK, tint) {   // tint: the sun's colour, white when a scene gives none (r403)\n  if (tint) SHIP_LIGHT.uSunC.value.copy(tint); else SHIP_LIGHT.uSunC.value.set(1, 1, 1);")])
p=open(R+'head/passage.js').read()
a1=p.index("  if (lsun.y < 0.06) {\n    PSG.sun.intensity = 0.30;"); a2=p.index("    PSG.hemi.intensity = 1.55;\n  }\n",a1)+len("    PSG.hemi.intensity = 1.55;\n  }\n")
p=p[:a1]+"  sunRig(lsun, PATCH_M * 0.5);\n"+p[a2:]
b1=p.index("  /* r395: the night's key is lifted to a grazing angle here as it is in psgStep"); e="  PSG.hemi.intensity = lsun.y < 0.06 ? 0.55 : 1.55;\n"
b2=p.index(e,b1)+len(e); p=p[:b1]+"  sunRig(lsun, hor);\n"+p[b2:]
c="  PSG.sun.position.copy(lsun).multiplyScalar(%s);\n"
for q in ('PATCH_M * 0.5','hor'): assert p.count(c%q)==1; p=p.replace(c%q,'')
i=p.index("  /* the sun, brought down from the globe into the local frame */"); f0=p.rindex("\nfunction ",0,i)+1
k=p.rfind("/*",0,f0); 
fn='''/* ── THE LAMPS OF THE NEAR FIELD (round 403) ─────────────────────────────────────────────
 * The sun's strength, its colour and the moon that takes its place are one law of the sun's height (its
 * sine), and ATMO.chunk.glsl has the same one for the ground and the sky. Until r403 the sun was put out
 * in one step, and the close-up and the descent each had a copy of the step. */
const SUN_WARM = new THREE.Color(0xfff4e2);
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const moonlit = (h) => 1 - sstep(-0.02, 0.06, h);
const airMass = (h) => 1 / (h + 0.50572 * Math.pow(Math.asin(h) * 180 / Math.PI + 6.07995, -1.6364));
function sunTint(h) {
  const m = Math.max(airMass(Math.max(0.04, Math.min(1, h))) - 1.387, 0);
  const T = [0.10, 0.15, 0.24].map((k) => Math.exp(-k * m)), l = 0.2126 * T[0] + 0.7152 * T[1] + 0.0722 * T[2];
  return T.map((x) => x / l);
}
function keyK(h) { return Math.min(1, 0.35 + 1.5 * Math.max(h, 0)) * (1 - moonlit(h)) + 0.10 * moonlit(h); }
function sunRig(L, far) {
  const n = moonlit(L.y);
  PSG.sun.position.set(L.x, Math.max(L.y, 0.06 + 0.04 * n), L.z).normalize().multiplyScalar(far);
  PSG.sun.intensity = 3.0 * keyK(L.y);
  PSG.hemi.intensity = 1.55 + (0.55 - 1.55) * n;
  PSG.tint.fromArray(sunTint(L.y).map((x) => x + (1 - x) * n));
  PSG.sun.color.copy(SUN_WARM).multiply(new THREE.Color().setRGB(PSG.tint.x, PSG.tint.y, PSG.tint.z));
}

'''
assert k>0
p=p[:k]+fn+p[k:]
t="  PSG.scene.add(PSG.sun, PSG.sun.target);\n"; assert p.count(t)==1
p=p.replace(t,t+"  PSG.tint = new THREE.Vector3(1, 1, 1);\n")
x="window.SHIPS_PSG = { "; assert p.count(x)==1; p=p.replace(x, x+"sunTint, keyK, moonlit, ")
open(S+'js/passage.js','w').write(p)
edit('js/app.js',[("NP.sun.intensity / 3.0, NP.hemi.intensity / 1.55);","NP.sun.intensity / 3.0, NP.hemi.intensity / 1.55, NP.tint);")])
