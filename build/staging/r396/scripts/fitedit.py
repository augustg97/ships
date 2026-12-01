p='/Users/augustgweon/Ships/build/staging/r396/scripts/r396_edit.py'; s=open(p).read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
rep("pow(max(uWind, 0.1), 3.41) / 0.55, 1e-5, 0.4);   // 0.55:","pow(max(uWind, 0.1), 3.41) / 0.485, 1e-5, 0.4);   // 0.485:")
rep("float patchN = (fbm((vRest + uDrift) * 0.055 + vec2(drift * 0.10, 0.0)) - 0.48) / 0.135;","cut = 0.823 * cut + 0.306;                       // four waves and a noise have thinner tails than a normal surface: fitted over 4-15 m/s (r396 fit.py)\n  float patchN = (fbm((vRest + uDrift) * 0.055 + vec2(drift * 0.10, 0.0)) - 0.485) / 0.123;")
rep("0.72 * vCrest / max(vSig, 0.02) + 0.69 * patchN;","0.60 * vCrest / max(vSig, 0.02) + 0.80 * patchN;")
rep("smoothstep(cut - 0.12, cut + 0.30, high) * mix(0.55,","smoothstep(cut - 0.10, cut + 0.10, high) * mix(0.485,")
open(p,'w').write(s)
