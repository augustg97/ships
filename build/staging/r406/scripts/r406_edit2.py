P='/Users/augustgweon/Ships/web/shaders/FRAG.frag.glsl'
s=open(P).read()
def rep(a,b):
    global s
    assert s.count(a)==1, ('anchor', a[:70], s.count(a)); s=s.replace(a,b)
rep('''  /* r406: THE SUNLIT SHARE TAKES THE SUN'S COLOUR AT THE SUN'S HEIGHT THERE. hSun is the sine of the sun's
     height over the local horizon, so the light along the terminator comes through the most air and is red, as
     it is on the ship and the water in the close-up at that height (ATMO's sunTint, the same law, A-SUNTINT).
     From 46 degrees up it is white, so the middle of the day side does not move. Under the horizon the moon
     takes over as it does in the close-up (moonlit), and the night floor (0.32) keeps no colour. Until r406 the
     terminator was a grey cosine: the ground at a 2-degree sun was lit as white as at noon. */
  col *= mix(vec3(0.32), mix(sunTint(hSun), vec3(1.0), moonlit(hSun)), day);
''', '''  /* r406: THE GROUND ON THE GLOBE IS LIT AS THE CLOSE-UP'S GROUND IS, AT THE SUN'S HEIGHT THERE. hSun is the sine
     of the sun's height over the local horizon. LAND_FRAG lights flat ground with a direct beam, 0.80 lam (1.06, 1, 0.90)
     in the sun's colour (ATMO's sunTint, reddened by the air it comes through; the moon's at night), and a sky of
     0.26 (0.80, 0.96, 1.22). globeSunC is that light's colour at hSun, over the same light under a white sun, so it
     changes the hue and not the brightness, and from 46 degrees up it is 1. Near the terminator the beam is red but
     weak against the sky, so the ground warms by about five per cent in red and cools as much in blue, over a
     band from about 3 to 30 degrees of sun. A first cut tinted the whole lit share by sunTint and drew an orange
     stripe on Africa and a green one on the sea (red light on blue water); the close-up's law says the sky lights
     flat ground at a low sun, and the ground is not orange. The night floor (0.32) keeps no colour. */
  col *= mix(vec3(0.32), globeSunC(hSun), day);
''')
rep('''/* ── atmosphere ──''' if s.count('/* ── atmosphere ──')==1 else 'XX', '''/* ── atmosphere ──''')
fn='''
/* r406: the colour of the close-up's flat-ground light at a sun height h (its sine), over the same light under a white sun */
vec3 globeSunC(float h){
  float m = moonlit(h);
  float D = 0.80 * max(h, 0.06 + 0.04 * m) * min(1.0, 0.35 + 1.5 * max(h, 0.0));
  vec3 W = D * vec3(1.06, 1.0, 0.90), A = 0.26 * vec3(0.80, 0.96, 1.22);
  return (W * mix(sunTint(h), vec3(1.0), m) + A) / (W + A);
}
'''
rep('#include "ATMO.chunk.glsl"\n', '#include "ATMO.chunk.glsl"\n'+fn)
open(P,'w').write(s); print('ok')
