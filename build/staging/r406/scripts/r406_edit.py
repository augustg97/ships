import sys
P='/Users/augustgweon/Ships/web/shaders/FRAG.frag.glsl'
s=open(P).read()
def rep(a,b):
    global s
    assert s.count(a)==1, ('anchor', a[:70], s.count(a)); s=s.replace(a,b)
rep('#include "GROUND.chunk.glsl"\n', '#include "ATMO.chunk.glsl"\n#include "GROUND.chunk.glsl"\n')
rep('''    /* warm on the terminator, the way sunlit tops look from orbit at the day/night line */
    cc = mix(cc, cc * vec3(1.16, 0.92, 0.78),
             smoothstep(0.34, 0.02, abs(dot(n, L))) * 0.75);
''', '''    /* r406: the warmth on the terminator is the sun's colour at its height, which the day term below gives the
       cloud and the ground alike. Until r406 the cloud had a warm band of its own, (1.16, 0.92, 0.78) within
       20 degrees of the line on both sides of it, and the ground under it was lit white. */
''')
rep('''  float day = smoothstep(-0.26, 0.20, dot(n, normalize(uSun)));
  /* 1.18 on the day side drove the lit hemisphere past white before the gamma even ran */
  col *= mix(0.32, 1.00, day);
''', '''  float hSun = dot(n, normalize(uSun));
  float day = smoothstep(-0.26, 0.20, hSun);
  /* 1.18 on the day side drove the lit hemisphere past white before the gamma even ran */
  /* r406: THE SUNLIT SHARE TAKES THE SUN'S COLOUR AT THE SUN'S HEIGHT THERE. hSun is the sine of the sun's
     height over the local horizon, so the light along the terminator comes through the most air and is red, as
     it is on the ship and the water in the close-up at that height (ATMO's sunTint, the same law, A-SUNTINT).
     From 46 degrees up it is white, so the middle of the day side does not move. Under the horizon the moon
     takes over as it does in the close-up (moonlit), and the night floor (0.32) keeps no colour. Until r406 the
     terminator was a grey cosine: the ground at a 2-degree sun was lit as white as at noon. */
  col *= mix(vec3(0.32), mix(sunTint(hSun), vec3(1.0), moonlit(hSun)), day);
''')
open(P,'w').write(s); print('ok')
