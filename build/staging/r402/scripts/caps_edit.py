H='/Users/augustgweon/Ships/build/staging/r402/head/'; T='/Users/augustgweon/Ships/build/staging/r402/tree/'; S='/Users/augustgweon/Ships/build/staging/r402/scripts/'
def rep(t,a,b):
    assert t.count(a)==1,(t.count(a),a[:80]); return t.replace(a,b)
p=T+'shaders/SEA_FRAG.frag.glsl'; t=open(p).read()
i=t.index('  float W = clamp(3.84e-6'); j=t.index('  float streakFade = 1.0')
old=t[i:j]
lines=old.split('\n')
# the law goes to the chunk; what is measured here stays here
W=[l for l in lines if l.strip().startswith(('float W','float tq','float cut'))]
com=old[old.index('  /* r397: what a pixel'):old.index('  float patchSeen')]
pa=[l for l in lines if l.strip().startswith(('float patchSeen','float patchN'))]
assert len(W)==3 and len(pa)==2
ch=open(S+'CAPS.chunk.glsl').read()
ch+='\n'.join(w.replace('uWind','wind') for w in W)+'\n'+com+'''  float shown = 0.36 * seenC + 0.64 * seenP * seenP;
  float high = 0.60 * crestN + 0.80 * patchN * seenP;
  float over = (mix(cut, 0.823 * cut + 0.306, shown) - high) / sqrt(1.0 - shown + 0.0034);
  float tail = 0.5 * exp(-0.717 * abs(over) - 0.416 * over * over);
  return over > 0.0 ? tail : 1.0 - tail;
}
'''
open(T+'shaders/CAPS.chunk.glsl','w').write(ch)
assert '  float foam = over > 0.0 ? tail : 1.0 - tail;\n' in t
t=t[:i]+'\n'.join(pa)+'\n'+t[j:]
t=rep(t,'  float foam = over > 0.0 ? tail : 1.0 - tail;\n','  float foam = capFoam(uWind, crest / max(sqrt(varAll), 0.02), varSeen / max(varAll, 1e-6), patchN, patchSeen);\n')
t=rep(t,'#include "RASTER.chunk.glsl"\n','#include "RASTER.chunk.glsl"\n#include "CAPS.chunk.glsl"\n')
open(p,'w').write(t)
p=T+'shaders/FRAG.frag.glsl'; t=open(p).read()
i=t.index('      float ct = crest / max(wamp, 0.0001);'); j=t.index('    }\n    /* and a broad haze of spray',i)
t=t[:i]+'''      /* r402: the close-up's own law (CAPS): the share of the sea that the wind breaks, in patches, on the crests. Until r402 every crest
         over a limit was white, and as there are four waves and they are sines, the white lay in columns of dots. */
      float vAll = 0.0, aAll = 0.0;
      for (int i = 0; i < 4; i++) { vAll += 0.5 * uWave[i].w * uWave[i].w; aAll += uWave[i].w; }
      float seen = clamp(wamp / max(aAll, 1e-4), 0.0, 1.0), pSeen = 1.0 - smoothstep(0.5, 2.0, 0.055 * uMPP);
      vec2 pm = localMetres(vPos);
      float pN = pSeen > 0.0 ? (fbm(pm * 0.055 + vec2(uTime * 0.05, 0.0)) - 0.485) / 0.123 : 0.0;
      float white = capFoam(uWind, crest / max(sqrt(vAll), 0.02), seen * seen, pN, pSeen) * 0.485 * uLyWind;
      col = mix(col, vec3(0.90, 0.935, 0.95), clamp(white, 0.0, 0.9) * seen);
'''+t[j:]
t=rep(t,'#include "GROUND.chunk.glsl"\n','#include "GROUND.chunk.glsl"\n#include "CAPS.chunk.glsl"\n')
open(p,'w').write(t)
t=open(p).read()
i=t.index('      float vAll = 0.0, aAll = 0.0;'); j=t.index('      vec2 pm = localMetres(vPos);')
t=t[:i]+'      float pSeen = 1.0 - smoothstep(0.5, 2.0, 0.055 * uMPP);\n'+t[j:]
a='    /* Sun glint. Blinn-Phong'
t=rep(t,a,'''    float vAll = 0.0, aAll = 0.0, sAll = 0.0;      // r402: the sea's variance, its amplitude, and the slope its four waves hold
    for (int i = 0; i < 4; i++) { float A = uWave[i].w, k = 6.2831853 / uWave[i].z; vAll += 0.5 * A * A; aAll += A; sAll += 0.5 * k * k * A * A; }
    float seen = clamp(wamp / max(aAll, 1e-4), 0.0, 1.0);

'''+a)
t=rep(t,'           * mix(1.0, 5.5, uZoom);','''           * mix(1.0, 5.5, uZoom) * (1.0 - seen);
    /* r402: and where the waves are seen, the sun on them is the close-up's: Cox and Munk's slopes about the waves that are drawn (SEA_FRAG) */
    float ml = dot(waveN, L), mv = max(dot(waveN, V), 0.02);
    if (seen > 0.0 && ml > 0.0) {
      float nh = max(dot(waveN, Hv), 0.05), t2 = 1.0 / (nh * nh) - 1.0, s2all = 0.003 + 0.00512 * uWind;
      float s2 = max(s2all - seen * seen * sAll, 0.33 * s2all), F = 0.02 + 0.98 * pow(1.0 - clamp(dot(V, Hv), 0.0, 1.0), 5.0);
      col += 3.0 * exp(-vec3(0.10, 0.15, 0.24) / max(dot(n, L), 0.04)) * smoothstep(0.0, 0.03, dot(n, L)) * seen
             * F * exp(-t2 / s2) / (12.566 * s2 * nh * nh * nh * nh * mv);
    }''')
t=rep(t,'    col = mix(col, vec3(0.86, 0.90, 0.94), foam * breakF * 0.70);','    col = mix(col, vec3(0.86, 0.90, 0.94), foam * breakF * 0.70 * (1.0 - smoothstep(0.0, 0.5, seen)));   // r402: the map\'s wind marks, which are kilometres long, go as the water comes')
open(p,'w').write(t)
