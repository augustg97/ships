import sys,re
H='/Users/augustgweon/Ships/build/staging/r402/head/'; T='/Users/augustgweon/Ships/build/staging/r402/tree/'; S='/Users/augustgweon/Ships/build/staging/r402/scripts/'
def rd(p): return open(H+p,encoding='utf-8').read()
def wr(p,t): open(T+p,'w',encoding='utf-8').write(t)
def rep(t,a,b,n=1):
    assert t.count(a)==n,(t.count(a),a[:90]); return t.replace(a,b)
def cut(t,a,b,new):
    i=t.index(a); j=t.index(b,i); assert t.count(a)==1,a; return t[:i]+new+t[j:]
for k in ('GROUND','RASTER'): wr(f'shaders/{k}.chunk.glsl',open(S+k+'.chunk.glsl').read())
# ── the sea ends where the land's own surface begins
t=rd('shaders/SEA_FRAG.frag.glsl')
t=rep(t,'''  vec3 t = texture2D(uDepth, fract(uv)).rgb;
  return (t.r * 65280.0 + t.g * 255.0) / 65535.0 * SEA_ELEV_SPAN + SEA_ELEV_MIN - uSeaLevel;
}''','''  else return rasterElev(vec2(uv.x - 0.5, 0.5 - uv.y) * vec2(6.2831853, 3.14159265)).x;   // r402: the surface the land is built on
  vec3 t = texture2D(uDepth, fract(uv)).rgb;
  return (t.r * 65280.0 + t.g * 255.0) / 65535.0 * SEA_ELEV_SPAN + SEA_ELEV_MIN - uSeaLevel;
}''')
t=rep(t,'const float SEA_R_EARTH = 6371000.0;','#include "RASTER.chunk.glsl"\nconst float SEA_R_EARTH = 6371000.0;')
wr('shaders/SEA_FRAG.frag.glsl',t)
# ── the land's vertices
t=rd('shaders/LAND_VERT.vert.glsl')
t=rep(t,'  float e = landElev(uv);\n','  float e = rasterElev(ll).x;          // r402: the same surface the sea ends at\n')
t=rep(t,'const float LAND_R_EARTH','#include "RASTER.chunk.glsl"\nconst float LAND_R_EARTH')
t=rep(t,'  float amp = 0.22 * (','  float amp = 0.5 * (')
t=rep(t,'  float h = max(ldLand(e, amp, m), 0.0);\n',"""  /* r402: and the ground goes on down under the water. Held at the sea's level, a triangle of the shore ran from the land's height to
     nothing at its next vertex out to sea, so the coast stood at the edges of the mesh, a staircase of 100 m steps. Signed, the
     triangle meets the water where the ground does. */
  float h = ldLand(e, amp, m);
""")
i=t.index('varying float vH;'); j=t.index('#include "LAND_DETAIL',i)
t=t[:i]+"varying float vH;            /* the height the vertex was drawn at, over the sea or under it */\n\n"+t[j:]
wr('shaders/LAND_VERT.vert.glsl',t)
# ── the land
t=rd('shaders/LAND_FRAG.frag.glsl')
i=t.index('float hashL(vec2 p)'); j=t.index('/* ⚠ THE HILLSHADE DIFFERENTIATES')
t=t[:i]+'''#include "RASTER.chunk.glsl"
#include "GROUND.chunk.glsl"
/* noise over the ground itself, in metres, so that it stays where it is as the ship moves; the lattice is kept small enough for its
   hash, and w, the metres of ground a pixel covers, takes it to its mean before a pixel is as wide as it is */
float gHash(vec2 p) { p = mod(p, 1021.0); return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float gNoise(vec2 m, float L, float w) {
  float k = 1.0 - smoothstep(0.35 * L, 0.9 * L, w);
  if (k <= 0.0) return 0.5;
  vec2 p = m / L, i = floor(p), f = p - i, u = f * f * (3.0 - 2.0 * f);
  return mix(0.5, mix(mix(gHash(i), gHash(i + vec2(1, 0)), u.x), mix(gHash(i + vec2(0, 1)), gHash(i + vec2(1, 1)), u.x), u.y), k);
}

'''+t[j:]
t=cut(t,'float elevAtLL(vec2 ll){','void main(){','''/* r402: the raster's part from its own gradient, the detail's by difference, and gullies under the detail's own finest ridge */
float elevNear(vec2 m, vec2 d, vec3 e, float w) {
  vec2 q = m + d;
  float h = ldLand(max(e.x + dot(e.yz, d), 0.01), vAmpS, q);
  float k = vAmpS * smoothstep(0.0, 40.0, e.x);
  for (int i = 0; i < 2; i++) {
    float L = i == 0 ? 310.0 : 131.0;
    h += k * (i == 0 ? 0.16 : 0.07) * (1.0 - 2.0 * abs(gNoise(q.yx + q * 0.3, L, w) - 0.5));
  }
  return h;
}

''')
t=cut(t,'  float eF = rasterAtLL(vLL);','  if (vH <= 0.0','  vec4 eR = rasterElev(vLL);\n  float eF = eR.x;\n')
t=cut(t,'  /* ── THE DRAWN SURFACE DECIDES','  vec4 eR',"""  /* A pixel is ground where the triangle that covers it stands over the water (vH) or where the map says land. Only where both say
     water does the sea, which leaves every pixel the map calls land, own it: nothing is left to the paper behind. */
""")
t=cut(t,'  /* gradient in metres, from the same field','  /* ── ⚠ AND IT HAS TO BE LIT','''  /* the metres of ground one pixel covers, along the line of sight; the stencil is as fine as that and no finer than the gullies */
  vec3 toE = (uCam - vP) / dist;
  float w = dist * 6.8e-4 / max(abs(toE.y), 0.06);
  float stepM = max(22.0, w * 0.5);
  float cl = max(0.05, cos(vLL.y));
  vec2 m = vec2(vLL.x * cl, vLL.y) * LAND_R_EARTH;
  /* texels to metres: the map is 2 pi R cos(lat) round and pi R high */
  vec3 e3 = vec3(eF, eR.y / (6.2831853 * LAND_R_EARTH * cl * uTexel), -eR.z / (6.2831853 * LAND_R_EARTH * uTexel));
  float gE = elevNear(m, vec2(stepM, 0.0), e3, w) - elevNear(m, vec2(-stepM, 0.0), e3, w);
  float gN = elevNear(m, vec2(0.0, stepM), e3, w) - elevNear(m, vec2(0.0, -stepM), e3, w);
  /* +X is WEST, so the east gradient carries its own sign; until r402 it had the other, and a ridge was lit on its far side */
  vec3 real = normalize(vec3(gE / (2.0 * stepM), 1.0, -gN / (2.0 * stepM)));
  vec3 nrm = normalize(vec3(real.x * uLandLift, real.y, real.z * uLandLift));

  /* ── r402: WHAT THE GROUND IS. Cover by the climate (GROUND), in patches at a kilometre, 200 m and 30 m; crowns at 9 m. The strip
     beside the sea is sand where the ground is low and flat, and rock where it is steep. All of it is reflectance. */
  float n1 = 0.5 - 0.55 * ldDetail(m / 3000.0) + 0.4 * (gNoise(m, 470.0, w) - 0.5),   // the hollows hold the water
         n2 = 0.5 * gNoise(m, 190.0, w) + 0.5 * gNoise(m, 67.0, w);
  float n3 = gNoise(m, 29.0, w), n4 = gNoise(m, 9.0, w), slope = 1.0 - real.y;
  vec3 col = groundCover(vLL, eF, slope, n1, 0.7 * n2 + 0.3 * n3);
  float gr = length(e3.yz), low = 1.0 - smoothstep(0.004, 0.028, gr);
  vec3 sand = mix(vec3(0.40, 0.34, 0.25), vec3(0.15, 0.135, 0.115), 1.0 - smoothstep(0.0, 0.5, eF)) * (0.92 + 0.16 * n3);
  vec3 rock = vec3(0.175, 0.16, 0.14) * (0.5 + n2) * mix(0.5, 1.0, smoothstep(0.0, 3.0, eF));
  col = mix(col, rock, (1.0 - low) * (1.0 - smoothstep(0.4, 1.0, eF / (3.0 + 260.0 * gr * n2))));
  col = mix(col, sand, low * (1.0 - smoothstep(1.4, 2.6, eF + 1.2 * (n2 - 0.5))));
  col *= 0.74 + 0.28 * n3 + 0.24 * n4;

''')
t=cut(t,'  /* ── ⚠ AND IT HAS TO BE LIT','  /* ── ⚠ ONE ATMOSPHERE','''  /* ── r402: LIT BY THE SCENE'S SUN, as the ship and the water are. The sun's share falls with the height it stands at, and at night the
     moon's light comes from where the rig has it (psgDescent). It had been a fixed key from the south-west by day and by night,
     with a tone curve of its own on top. */
  vec3 L = normalize(uSun), K = L.y < 0.06 ? normalize(vec3(L.x, 0.10, L.z)) : L;
  float lam = max(dot(nrm, K), 0.0) * min(1.0, 0.35 + 1.5 * max(L.y, 0.0));
  col *= 0.80 * lam * vec3(1.06, 1.0, 0.90) + 0.26 * (0.5 + 0.5 * nrm.y) * vec3(0.80, 0.96, 1.22);

''')
t=cut(t,'  col *= atmoBright(uSun);\n','  gl_FragColor','''  col = pow(mix(col * atmoBright(uSun), skyClear(0.0) * atmoBright(uSun), haze(dist)), vec3(0.4545));

''')
i=t.index('/* Shaded from the same palette'); j=t.index('varying vec3 vP;')
t=t[:i]+'''/* The normal comes from the elevation field's own gradient, in metres, which is what gives a ridge its light and dark side. */
'''+t[j:]
wr('shaders/LAND_FRAG.frag.glsl',t)
# ── the globe's land takes the same cover as the eye comes down to it
t=rd('shaders/FRAG.frag.glsl')
a='    float lam = clamp(dot(nrm, normalize(vec3(0.55, 0.55, 0.58))), 0.0, 1.0);\n'
t=rep(t,a,'''    /* r402: and the cover its climate gives it, from 40 km down, where the close-up's ground is about to take over (GROUND) */
    float near = 1.0 - smoothstep(8.0, 30.0, uMPP);
    if (near > 0.0) col = mix(col, groundCover(vec2(uv.x - 0.5, 0.5 - uv.y) * vec2(6.2831853, 3.14159265), elev, 0.0,
                                               0.5 + 0.6 * (fbm(uv * vec2(36000.0, 18000.0)) - 0.5), 0.5 + 0.5 * (fbm(uv * vec2(160000.0, 80000.0)) - 0.5)), near);
'''+a)
t=rep(t,'    col += (fbm(uv * 2200.0) - 0.5) * 0.020;\n','    col += (fbm(uv * 2200.0) - 0.5) * 0.020;\n    col = mix(col, vec3(0.40, 0.46, 0.52), 0.19 * near);          // the close-up has 8 km of air in it at the handover\n')
t=rep(t,'uniform float uMPP;','#include "GROUND.chunk.glsl"\nuniform float uMPP;')
wr('shaders/FRAG.frag.glsl',t)
# ── the page
t=rd('js/app.js')
t=rep(t,"      uDepth: { value: z0.tex },\n","      uDepth: { value: z0.tex }, uClim: { value: null }, uMonth: { value: S.month },   // r402: GROUND\n")
t=rep(t,"  const upgradeTerrain = async () => {\n","""  const upgradeTerrain = async () => {
    /* r402: the climate of the land (GROUND), off the first paint: nothing before the descent reads it */
    try { mat.uniforms.uClim.value = await loadTex('fields/climate.png'); }
    catch (e) { console.warn('climate', e); if (FROZEN) fetchFaults.push('climate'); }
""")
t=rep(t,"  APP.about    = await get('data/about.json')    || null;\n","")
t=cut(t,"function openAbout() {","/* Everything the URL asks for","""/* r402: the About text is fetched when it is asked for, and is off the first paint */
async function openAbout() {
  const el = document.getElementById('about'), body = document.getElementById('aboutBody');
  body.innerHTML = '<h2>About</h2><p>Loading…</p>';
  el.classList.remove('hidden');
  const DV = (document.querySelector('meta[name="data-version"]') || {}).content || '0';
  try { APP.about = APP.about || await fetchRetry('data/about.json?v=' + DV, 'json'); body.innerHTML = APP.about.html; }
  catch (e) { body.innerHTML = '<h2>About</h2><p>This text could not be fetched. Close this and try again.</p>'; }
}

""")
wr('js/app.js',t)
t=rd('js/passage.js')
t=rep(t,"      uSeaLevel: { value: 0 }, uHasDepth: { value: 0 },\n    },","      uSeaLevel: { value: 0 }, uHasDepth: { value: 0 }, uTexel: { value: 1 / 8192 },\n    },")
t=rep(t,"      uCam: { value: new THREE.Vector3() }, uMPP: { value: 10 },\n","      uCam: { value: new THREE.Vector3() }, uTexel: { value: 1 / 8192 }, uClim: { value: null }, uMonth: { value: 6 },\n")
t=rep(t,"    PSG.sea.material.uniforms.uSeaLevel.value = gm.uSeaLevel.value;\n","    PSG.sea.material.uniforms.uSeaLevel.value = gm.uSeaLevel.value;\n    PSG.sea.material.uniforms.uTexel.value = gm.uTexel.value;\n")
t=rep(t,"    lu.uMPP.value = gm.uMPP.value;\n","    lu.uTexel.value = gm.uTexel.value; lu.uClim.value = gm.uClim.value; lu.uMonth.value = gm.uMonth.value;\n")
wr('js/passage.js',t)
t=open(T+'js/app.js').read()
t=rep(t,"  mat.uniforms.uMonthMix.value = S.month - Math.floor(S.month);\n","  mat.uniforms.uMonthMix.value = S.month - Math.floor(S.month);\n  mat.uniforms.uMonth.value = S.month;\n"); wr('js/app.js',t)
t=open(T+'shaders/LAND_FRAG.frag.glsl').read(); t=rep(t,'uniform float uMPP;\n',''); wr('shaders/LAND_FRAG.frag.glsl',t)
t=rd('shaders/LAND_DETAIL.chunk.glsl')
t=rep(t,'  return max(e + amp * ldDetail(m / 3000.0), e * 0.25);','''  /* r402: and it grows from nothing at the shore. Whole from the first metre, it stood a wall of up to half the amplitude along the
     water's edge, and the wall's foot was the mesh's. */
  return max(e + min(amp, 1.4 * e) * ldDetail(m / 3000.0), e * 0.25);''')
wr('shaders/LAND_DETAIL.chunk.glsl',t)
t=open(T+'shaders/LAND_FRAG.frag.glsl').read(); t=rep(t,'vAmpS * smoothstep(0.0, 40.0, e.x)','min(vAmpS, 1.4 * max(e.x, 0.0))'); wr('shaders/LAND_FRAG.frag.glsl',t)
