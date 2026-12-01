import sys
T=sys.argv[1]; p=T+'/shaders/SEA_FRAG.frag.glsl'; s=open(p).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:60]); s=s.replace(a,b)
rep("float crest = 0.0, varAll = 0.0, varSeen = 0.0, lost = 0.0;","float crest = 0.0, varAll = 0.0, varSeen = 0.0, shownS = 0.0, lost = 0.0;")
rep("    lost += k * k * e * (1.0 - seen * seen);\n","    shownS += k * k * e * seen * seen;\n")
rep("""     and the slope that is lost with it (lost, the mean square) is not forgotten: it widens the sun's glitter and lifts the angle
     the sky is seen at. */""","""     and the slope that is lost with it is not forgotten: r401 takes what is shown (shownS, the mean square) from the measured
     slope of the whole sea, and what remains spreads the sun's glitter and lifts the angle the sky is seen at. lost is the
     wakes' own, over and above the sea's. */""")
rep("""  float nv = max(dot(N, V), 0.0);
  float fres = 0.02 + 0.98 * pow(1.0 - min(1.0, sqrt(nv * nv + 0.5 * lost)), 5.0);""","""  /* r401: HOW ROUGH THE SEA IS IS MEASURED: Cox and Munk (1954), mean square slope 0.003 + 0.00512 U, from photographs of the sun's
     glitter. The waves and the ripple drawn above hold some of it, and s2 is the rest: what is finer than a pixel. A third
     of it is capillary waves that no wave here stands for (class); water full of bubbles is smoother (class). */
  float s2all = 0.003 + 0.00512 * uWind;
  float s2 = min((max(s2all - shownS - 0.030 * rs * rs, 0.33 * s2all)) * (1.0 - 0.65 * air) + lost, 0.25);
  float nv = max(dot(N, V), 0.0);
  float fres = 0.02 + 0.98 * pow(1.0 - min(1.0, sqrt(nv * nv + 0.5 * s2)), 5.0);""")
rep("sqrt(R.y * R.y + 2.0 * lost)","sqrt(R.y * R.y + 2.0 * s2)")
a=s.index("  vec3 Hv = normalize(L + V);\n  float rough"); b=s.index("  /* ── FOAM WHERE THE CREST")
s=s[:a]+"""  /* r401: the facets are the sea's own slopes, normal about the waves that are drawn, so the radiance is
     E F p / (4 cos(view) cos^4(tilt)) with Smith's shadowing. E is the sun that lights the foam (0.62 of white, at 48 degrees),
     through the air mass it comes through, which reddens it as it sets. Until r401 it was a power of a cosine times the
     view's Fresnel, 0.02 looking down, so from overhead the sun lay on no water and neither a swell nor a wake could be seen. */
  vec3 Hv = normalize(L + V);
  float nh = max(dot(N, Hv), 0.05), t2 = 1.0 / (nh * nh) - 1.0;
  float ml = max(dot(N, L), 0.02), mv = max(nv, 0.02);
  if (L.y > 0.0 && t2 < 12.0 * s2) {
    vec2 al = vec2(ml, mv) / sqrt(s2 * max(1.0 - vec2(ml * ml, mv * mv), 1e-4));
    vec2 g = max((1.0 - 1.259 * al + 0.396 * al * al) / (3.535 * al + 2.181 * al * al), 0.0) * step(al, vec2(1.6));
    float F = 0.02 + 0.98 * pow(1.0 - clamp(dot(V, Hv), 0.0, 1.0), 5.0);
    float glit = F * exp(-t2 / s2) / (3.14159 * s2 * nh * nh * nh * nh * 4.0 * mv * (1.0 + g.x + g.y));
    col += 3.0 * exp(-vec3(0.10, 0.15, 0.24) / max(L.y, 0.04)) * smoothstep(0.0, 0.03, L.y) * glit * vis;
  }

"""+s[b:]
rep("sky = mix(horizon, zenith, clamp(sqrt(R.y * R.y + 2.0 * s2), 0.0, 1.0));","sky = skyClear(sqrt(R.y * R.y + 2.0 * s2));")
rep("""  vec3 zenith  = vec3(0.085, 0.170, 0.290);
  vec3 horizon = vec3(0.360, 0.470, 0.585);
""","""  /* r401: the sky it reflects is the sky that is drawn over it (skyClear, ATMO), and all of it that Fresnel returns. Until r401 the
     water had a sky of its own, half as bright, and gave back seven tenths of that. */
""")
a=s.index("  /* ⚠ 0.86 put bright sky"); b=s.index("  vec3 col = mix(body, sky, fres")
s=s[:a]+s[b:]
rep("mix(body, sky, fres * 0.70)","mix(body, sky, fres)")
open(p,'w').write(s)
p=T+'/shaders/ATMO.chunk.glsl'; s=open(p).read()
s=s.rstrip('\n')+"""
/* r401: the clear sky at a height (the sine of its elevation), for the dome that is drawn and for the water that reflects it */
vec3 skyClear(float h){ return mix(vec3(0.760, 0.845, 0.930), vec3(0.185, 0.395, 0.740), pow(clamp(h, 0.0, 1.0), 0.42)); }
"""
open(p,'w').write(s)
p=T+'/shaders/SKY_FRAG.frag.glsl'; s=open(p).read()
rep("""  vec3 zenith  = vec3(0.185, 0.395, 0.740);
  vec3 horizon = vec3(0.760, 0.845, 0.930);
""","")
rep("  vec3 col = mix(horizon, zenith, pow(clamp(h, 0.0, 1.0), 0.42));","  vec3 col = skyClear(h);")
open(p,'w').write(s)
# r401: one haze
p=T+'/shaders/SEA_FRAG.frag.glsl'; s=open(p).read()
rep("const vec3 HORIZON_C = vec3(0.360, 0.470, 0.585);\n","")
rep("  col = mix(col, HORIZON_C, 1.0 - exp(-dist / 38000.0));","  col = mix(col, skyClear(0.0), haze(dist));")
open(p,'w').write(s)
p=T+'/shaders/ATMO.chunk.glsl'; s=open(p).read()
s+="""/* and the air between the eye and the thing: 38 km of it keeps a third. What it puts in the way is the light of the sky at the
   horizon, on the water, on the near land and on the Action's shore. Until r401 that was a colour half as bright as the sky's
   horizon, so the far sea ended in a dark band under it, and the Action's shore and spars had another haze of 2.4 km. */
float haze(float dist){ return 1.0 - exp(-dist / 38000.0); }
"""
open(p,'w').write(s)
p=T+'/shaders/LAND_FRAG.frag.glsl'; s=open(p).read()
rep("const vec3 HORIZON_C = vec3(0.360, 0.470, 0.585);\n","")
rep("""  col = mix(col, HORIZON_C, 1.0 - exp(-dist / 38000.0));
  col *= atmoBright(uSun);""","""  col *= atmoBright(uSun);""")
rep("""  col = clamp((col - 0.46) * 1.26 + 0.46, 0.0, 1.0);
""","""  col = clamp((col - 0.46) * 1.26 + 0.46, 0.0, 1.0);
  /* r401: after the ground's own tone, so that the haze is the sky's colour on the screen */
  col = pow(mix(pow(col, vec3(2.2)), skyClear(0.0) * atmoBright(uSun), haze(dist)), vec3(0.4545));
""")
open(p,'w').write(s)
p=T+'/shaders/BT_LAND_FRAG.frag.glsl'; s=open(p).read()
a=s.index(" * ⚠ ONE ATMOSPHERE."); b=s.index("varying vec3 vP;")
s=s[:a]+" * ⚠ ONE ATMOSPHERE. The ground fades by the water's haze to the sky's horizon (ATMO, r401). */\n"+s[b:]
rep("uniform vec3  uFogC;\nuniform float uFogD;\n",'#include "ATMO.chunk.glsl"\n')
rep("""  /* the Action's own fog law: squared exponent, the hulls' and the background's */
  float f = 1.0 - exp(-uFogD * uFogD * dist * dist);
  col = mix(col, uFogC, f);""","""  col = pow(mix(pow(col, vec3(2.2)), skyClear(0.0), haze(dist)), vec3(0.4545));""")
open(p,'w').write(s)
p=T+'/js/battle.js'; s=open('/Users/augustgweon/Ships/build/staging/r401/head/battle.js').read()
rep("new THREE.FogExp2(HORIZON, 0.00042)","new THREE.FogExp2(HORIZON, 0.0000725)")
rep("uFogC: { value: new THREE.Color(0xa9bcc6) }, uFogD: { value: 0.00042 },","")
rep("the fog is that sky's horizon. */","the fog is that sky's horizon.\n     r401: the water's haze (38 km) as three.js has it, equal to it at 5 km: until then the spars faded at 2.4 km and the hulls under them did not. */")
open(p,'w').write(s)
# r401: the beach is beside the sea
p=T+'/shaders/BT_LAND_FRAG.frag.glsl'; s=open(p).read()
rep("  col = mix(uShoreC, col, smoothstep(0.8, uShoreHi, e0));\n","""  /* r401: sand is low ground WITH THE SEA BESIDE IT. By height alone the polders, which are lower than the dunes before them,
     were a desert of sand to the horizon. Eight looks, 150 m and 450 m off; a basin the sea does not reach is raised (closeBasins). */
  float by = 0.0;
  for (int i = 0; i < 8; i++) {
    float a = 0.7853982 * float(i), r = mod(float(i), 2.0) < 0.5 ? 150.0 : 450.0;
    by += 1.0 - step(0.0, shoreElevF(vLL + vec2(cos(a) / cl, sin(a)) * r / BTL_R) - 0.001);
  }
  col = mix(uShoreC, col, max(smoothstep(0.8, uShoreHi, e0), 1.0 - smoothstep(0.0, 2.0, by)));
""")
rep("""  float g1 = vnoiseB(vP.xz * 0.011);               /* vegetation patchiness, ~90 m */
  float g2 = vnoiseB(vP.xz * 0.09);                /* ground grain, ~11 m */
""","""  float foot = dist * dist * 4.0e-4 / max(uCam.y - vP.y, 1.0);   /* r401: the ground one pixel covers along the line of sight */
  float g1 = mix(vnoiseB(vP.xz * 0.011), 0.5, smoothstep(45.0, 150.0, foot));   /* vegetation patchiness, ~90 m */
  float g2 = mix(vnoiseB(vP.xz * 0.09), 0.5, smoothstep(5.0, 18.0, foot));      /* ground grain, ~11 m */
""")
open(p,'w').write(s)
# r401: the page
H='/Users/augustgweon/Ships/build/staging/r401/head/'
s=open(H+'index.html').read()
rep('<b>The Action</b><span>a fleet from the water</span>','<b>The Action</b>')
rep('</head>','''<!-- a script that does not arrive is asked for again, three times, and then the page says so (r401) -->
<script>{let bad=0;addEventListener('error',e=>{if(bad||!e.target.src||e.target.tagName!='SCRIPT')return;bad=1;const n=+sessionStorage.retry||0;
if(n<3){sessionStorage.retry=n+1;setTimeout(()=>location.reload(),900*(n+1))}
else{delete sessionStorage.retry;setTimeout(()=>{document.body.insertAdjacentHTML('beforeend','<p style="position:fixed;z-index:99;left:0;right:0;top:40%;text-align:center;font:italic 19px Georgia,serif">Part of this page did not arrive. Reload it to try again.</p>')},900)}},true);
addEventListener('load',()=>{if(!bad)delete sessionStorage.retry})}</script>
</head>''')
open(T+'/index.html','w').write(s)
s=open(H+'styles.css').read()
rep("max-height:calc(100vh - 430px);overflow-y:auto}","max-height:calc(100vh - 374px - var(--erabar-h,113px));overflow-y:auto}")
open(T+'/css/styles.css','w').write(s)
