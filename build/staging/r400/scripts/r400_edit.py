# r400: the wake's waves are slopes of the water, from the dispersion. Reads web/shaders at HEAD (head/), writes the tree given.
import sys
S='/Users/augustgweon/Ships/build/staging/r400/head/SEA_FRAG.frag.glsl'
t=open(S).read()
def cut(a,b,new):
    global t
    assert t.count(a)==1,(a,t.count(a)); i=t.index(a); j=t.index(b,i); t=t[:i]+new+t[j:]
def rep(a,b):
    global t
    assert t.count(a)==1,(a,t.count(a)); t=t.replace(a,b)
rep('float shipWake(vec2 rel, vec2 dir, float loa, float beamB, float kn, float dist, float drift){',
'''float shipWake(vec2 rel, vec2 dir, float loa, float beamB, float kn, float dist, float drift, vec2 hv, float fr, float px, inout vec2 slope, inout float lost){''')
rep('''     Both come out of one piece of physics, so both are drawn from it. At a point m =
     across/aStem inside the wedge, stationary phase picks the wave direction theta that
     contributes: tan(theta) = (1 -/+ sqrt(1 - 8 m^2)) / (4 m) — the '-' root is the
     transverse family, the '+' root the divergent — and the phase there is
     k0 * aStem * (cos t + m sin t) / cos^2 t, k0 = g/V^2. The factor runs from 1.00 on
     the track to 1.53 at the cusp, which is exactly the backward curl every aerial
     photograph shows, and the discriminant hitting zero at m = 1/(2*sqrt(2)) IS the
     19.47-degree wedge — the same number, from the same dispersion, not a second model.
''','''     Both come out of one piece of physics, so both are drawn from it. At a point m =
     across/aStem inside the wedge, stationary phase picks the wave direction theta that
     contributes: tan(theta) = (1 -/+ sqrt(1 - 8 m^2)) / (4 m) — the '-' root is the
     transverse family, the '+' root the divergent. r400: the phase those are the roots of is
     k0 * aStem * sec(theta) * (1 - m tan(theta)), k0 = g/V^2: 1.00 on the track and 0.92 at
     the cusp, so a transverse crest lies 9 per cent farther astern at its ends. Until r400 the
     sign before m was a plus, which made it 1.53 and bent every crest forward. The
     discriminant reaches zero at m = 1/(2*sqrt(2)), the 19.47-degree wedge.
''')
cut("  /* ── 2-3. THE KELVIN PATTERN","  /* ── 4. THE BOW WAVE, a crest hugging",'''  /* ── 2-3. THE KELVIN WAVES ─────────────────────────────────────────────────────────
     r400: THEY ARE SLOPES OF THE WATER, and light finds them as it finds the swell's. Until r400 they were white paint on a flat sea.
     The height is Michell's for a wedge bow (1898; Tuck's form): the free-wave amplitude is (2/pi) tan(aE)/k0 times
     1 - exp(-k0 T sec^2), the same in every direction, and stationary phase makes of it a sqrt(2 pi / |psi''|), with
     psi'' = k0 x sec^3 (1 - 2t^2)/(1 + 2t^2). At the cusp the two families are one and the height is Airy's, which is
     the ceiling here; outside it the height falls as Airy's function does. aE, the half angle of entrance, is
     1.67 B/L and T is 0.4 B (class figures). A wave is never steeper than Michell's 0.44, and what would be is broken water.
     Each family fades as its own length, along its own direction, comes down to the pixel's; what is lost is kept as
     roughness, as the swell's is. */
  float V      = kn * 0.5144;                       /* knots to metres per second */
  float k0     = 9.81 / (V * V);
  float xs     = max(aStem, 1.57 / k0);             /* a quarter of a wave abaft the stem */
  float m      = across / xs;
  float mc     = min(m, 0.35355);
  float disc   = sqrt(max(0.0, 1.0 - 8.0 * mc * mc));
  float kx     = k0 * xs;
  float z      = 1.961 * pow(kx, 0.66667) * max(0.0, m - 0.35355);
  float reach  = smoothstep(0.0, 0.55, fade) * exp(-0.77 * z - 0.195 * z * z) * smoothstep(0.0, 0.8 / k0 + beamB * 0.15, aStem);
  if (reach > 0.004) {
    vec2  side = vec2(-dir.y, dir.x) * sign(dot(rel, vec2(-dir.y, dir.x)) + 1e-6);
    float a0   = 0.63662 * min(1.67 * beamB / loa, 0.6) / k0;
    float airy = 0.773 * pow(1.0 / (0.6495 * kx), 0.33333);
    for (int f = 0; f < 2; f++) {
      float t = f == 0 ? (mc > 1e-3 ? (1.0 - disc) / (4.0 * mc) : mc) : (1.0 + disc) / (4.0 * max(mc, 0.02));
      float s2 = 1.0 + t * t, sec = sqrt(s2);
      float k = k0 * s2;
      float a = a0 * (1.0 - exp(-k * 0.4 * beamB)) * min(airy, sqrt(6.2831853 / max(kx * sec * s2 * abs(1.0 - 2.0 * t * t) / (1.0 + 2.0 * t * t), 1e-4)));
      /* the divergent family is drawn outside the water her hull has broken, and the transverse abaft her */
      float gate = reach * (f == 0 ? smoothstep(-soft, soft, aft) : smoothstep(beamB * 0.35, beamB * 0.8, across));
      float ak = a * k * gate;
      vec2  g = k0 * sec * (-dir) - k0 * sec * t * side;          // the phase's own gradient, k0 sec^2 long
      float seen = 1.0 - smoothstep(0.8, 3.0, length(vec2(dot(g, hv) * fr, dot(g, vec2(-hv.y, hv.x)) * px)));
      float ph = kx * sec * (1.0 - mc * t) + (f == 0 ? 0.7854 : -0.7854);
      float st = min(ak, 0.40);
      slope += g / k * st * seen * cos(ph);
      lost  += 0.5 * st * st * (1.0 - seen * seen);
      /* r400: what is over-steep has broken, along its crest */
      w += smoothstep(0.22, 0.44, ak) * 0.50 * mix(0.35, smoothstep(0.1, 0.95, sin(ph)), seen);
    }
  }

''')
a="  /* ── THEIR WAKES — one call per hull with way on"; b="  w = clamp(w, 0.0, 0.85);"
i=t.index(a); j=t.index(b); blk=t[i:j]; t=t[:i]+"  /* ── THE WHITE OF THEIR WAKES, summed above with their waves ── */\n"+t[j:]
assert blk.count('dist, drift);')==2
blk=blk.replace('dist, drift);','dist, drift, hv, fr, px, wakeS, lost);').replace('  float w = 0.0;\n','  float w = 0.0;\n  vec2 wakeS = vec2(0.0);\n',1)
rep("  vec2 rp = vP.xz * 0.42;\n  float drift = uTime * 0.30;\n","  float drift = uTime * 0.30;\n"+blk+"  wn = normalize(wn - vec3(wakeS.x, 0.0, wakeS.y));     // both are small: the swell's slopes and the wakes' add\n  vec2 rp = vP.xz * 0.42;\n")
open(sys.argv[1],'w').write(t)
t=open(sys.argv[1]).read()
rep('inout vec2 slope, inout float lost){','inout vec2 slope, inout float lost, inout float air){')
cut("  float halfW  = beamB * (0.5 + 1.1","  /* ── 2-3. THE KELVIN WAVES",'''  /* r400: what the screws and the hull have broken is foam for some seconds and water full of fine bubbles for minutes. So the
     band is two things: foam in patches, whose share of the surface falls by half in every 25 s of her way, and under it pale
     water (air) that lasts the length of the wake and is smoother than the sea beside it. Its edge is as ragged as the
     turbulence that made it. Until r400 it was one strip of grey between two ruled lines. (25 s and the colour are class figures.) */
  float halfW  = beamB * (0.42 + 0.9 * sqrt(clamp(aft / len, 0.0, 1.0)));
  if (aft > -soft * 2.0 && across < halfW * 1.8) {
    float lat  = dot(rel, vec2(-dir.y, dir.x));
    float sz   = beamB * 0.22, s1 = 1.0 - smoothstep(0.3, 1.2, fr / sz), s2 = 1.0 - smoothstep(0.3, 1.2, 4.0 * fr / sz);
    float big  = s1 > 0.0 ? mix(0.5, fbm(vec2(aft / (sz * 5.0), lat / (sz * 1.6))), s1) : 0.5;
    float fine = s2 > 0.0 ? mix(0.5, fbm(vec2(aft / (sz * 1.1) + 7.3, lat / (sz * 0.5))), s2) : 0.5;
    float edge = across / (halfW * (0.55 + 0.9 * big));
    float body = smoothstep(-soft, soft, aft) * smoothstep(1.05, 0.55, edge) * smoothstep(0.0, 0.5, fade);
    float age  = max(aft, 0.0) / max(kn * 0.5144, 0.3);
    float cover = min(0.80, clamp(kn / 17.0, 0.14, 1.15) * (0.15 + 0.65 * exp(-age / 36.0)) * (0.35 + 0.65 * fade));
    float grain = mix(cover, smoothstep(1.0 - cover - 0.26, 1.0 - cover + 0.26, 0.5 + ((0.55 * big + 0.45 * fine) - 0.5) * 2.6), s1);
    air = max(air, body * (0.30 + 0.45 * big) * min(1.0, churnSpd));
    w  += body * grain * 0.85;
  }

''')
cut("  /* ── 4. THE BOW WAVE, a crest hugging","  /* ⚠ and NOT another * spd",'''  /* ── 4. THE BOW WAVE ──────────────────────────────────────────────────────────────
     r400: its height is Noblesse's (2008), 2.2 tan(aE) V^2/g / (1 + F_T), F_T on the draught, and it stands 1.1 V^2/g / (1 + F_T)
     abaft the stem. The water it breaks lies along her side, about two heights broad, and is spent in three of that length.
     A 366 m ship at 20 knots throws one of 3 m. Until r400 it was a half-moon of grey as broad as the ship, on every hull at
     every speed. */
  float FT = 1.0 + V / sqrt(9.81 * 0.4 * beamB), zb = 2.2 / FT * min(1.67 * beamB / loa, 0.6) / k0, xb = 1.1 / (k0 * FT);
  float ub = clamp(aStem / (0.35 * loa), 0.0, 1.0);
  float off = across - 0.5 * beamB * ub * (2.0 - ub);         /* out from her side, the bow taken as a parabola */
  float bw = zb * (1.2 + 1.2 * min(aStem / (3.0 * xb), 1.0)), bs = max(bw, px * 0.7);
  if (aStem > -bs && aStem < 5.0 * xb + bs && off < bs * 1.6) {
    float gr = 1.0 - smoothstep(0.3, 1.2, fr / (zb * 1.2));
    float bn = gr > 0.0 ? mix(0.5, fbm(vec2(aStem / (zb * 1.6) - drift, off / (zb * 0.7))), gr) : 0.5;
    w += smoothstep(-bs * 0.6, bs * 0.8, aStem) * (1.0 - smoothstep(1.5 * xb, 4.5 * xb, aStem)) *
         smoothstep(bs * 1.4, bs * 0.2, off) * (bw / bs) * mix(0.5, smoothstep(0.30, 0.62, bn), gr) * 0.80;
  }

''')
assert t.count('wakeS, lost);')==2; t=t.replace('wakeS, lost);','wakeS, lost, air);')
rep('  vec2 wakeS = vec2(0.0);\n','  vec2 wakeS = vec2(0.0);\n  float air = 0.0;\n')
rep('* rippleFade;','* rippleFade * (1.0 - 0.6 * air);')
rep('  float vis = shadowOn(','  body = mix(body, vec3(0.085, 0.205, 0.235), air);   // r400: water with bubbles in it sends light back\n  float vis = shadowOn(')
open(sys.argv[1],'w').write(t)
