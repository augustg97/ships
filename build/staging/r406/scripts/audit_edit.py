P='/Users/augustgweon/Ships/Research/audit-hulls.js'
s=open(P).read()
a='''      if (w > 0.02) say('passage.js', 'a sun put out in one step', `the key moves ${w.toFixed(3)} in a thousandth at ${at.toFixed(3)}`); } }
'''
assert s.count(a)==1
b=a+'''
  /* ── A-GLOBESUN (round 406): THE GLOBE'S GROUND IS LIT BY THE CLOSE-UP'S LAW AT THE SUN'S HEIGHT THERE. FRAG's one day/night term takes
     globeSunC(hSun), whose beam and sky are LAND_FRAG's flat-ground light (read out of both shaders' text and compared), with ATMO's sunTint
     and moonlit. Run here with A-SUNTINT's tint: 1 from 46 degrees up, warmer in red and cooler in blue at a sun 3 to 20 degrees up, no
     channel off by more than a tenth anywhere, and white under the horizon. The cloud keeps no warm band of its own. Until r406 the
     terminator was a grey cosine, and the cloud alone was warmed, by (1.16, 0.92, 0.78) on both sides of the line. */
  { const F = SHADERS['FRAG.frag'] || '', LF = SHADERS['LAND_FRAG.frag'] || '', bad = (k, d) => say('FRAG', k, d);
    const g = /vec3 globeSunC\\(float h\\)\\{\\s*float m = moonlit\\(h\\);\\s*float D = ([\\d.]+) \\* max\\(h, 0\\.06 \\+ 0\\.04 \\* m\\) \\* min\\(1\\.0, 0\\.35 \\+ 1\\.5 \\* max\\(h, 0\\.0\\)\\);\\s*vec3 W = D \\* vec3\\(([^)]*)\\), A = ([\\d.]+) \\* vec3\\(([^)]*)\\);\\s*return \\(W \\* mix\\(sunTint\\(h\\), vec3\\(1\\.0\\), m\\) \\+ A\\) \\/ \\(W \\+ A\\);/.exec(F);
    const l = /col \\*= ([\\d.]+) \\* lam \\* vec3\\(([^)]*)\\) \\* mix\\(sunTint\\(L\\.y\\), vec3\\(1\\.0\\), moonlit\\(L\\.y\\)\\) \\+ ([\\d.]+) \\* \\(0\\.5 \\+ 0\\.5 \\* nrm\\.y\\) \\* vec3\\(([^)]*)\\);/.exec(LF);
    const nums = (t) => t.split(',').map(Number), same = (x, y) => x.length === y.length && x.every((v, i) => Math.abs(v - y[i]) < 1e-9);
    if (!/#include "ATMO\\.chunk\\.glsl"/.test(F) && !/float sunTint\\(/.test(F)) bad('a globe under another sun', 'FRAG has not the ATMO law');
    if (!g) bad('a globe under another sun', 'no globeSunC of the close-up form');
    else if (!l) say('LAND_FRAG', 'the close-up ground under another law', 'flat-ground light not found');
    else if (+g[1] !== +l[1] || +g[3] !== +l[3] || !same(nums(g[2]), nums(l[2])) || !same(nums(g[4]), nums(l[4]))) bad("a globe lit by another rig than the close-up's ground", `beam ${g[1]} (${g[2]}) sky ${g[3]} (${g[4]}) for ${l[1]} (${l[2]}) sky ${l[3]} (${l[4]})`);
    if (!/col \\*= mix\\(vec3\\(0\\.32\\), globeSunC\\(hSun\\), day\\);/.test(F) || !/float hSun = dot\\(n, normalize\\(uSun\\)\\);/.test(F)) bad('a terminator of one colour', 'the day term does not take globeSunC(hSun)');
    if (/vec3\\(1\\.16, 0\\.92, 0\\.78\\)/.test(F)) bad('a cloud with a warm band of its own', 'the r406-removed cloud warmth is back');
    const SK = SHADERS['SKY_FRAG.frag'], T = /const vec3 SUN_TAU = vec3\\(([^)]*)\\);/.exec(SK), M = /float airMass\\(float h\\)\\s*\\{\\s*return ([^;]+);/.exec(SK);
    if (g && T && M) { const tau = nums(T[1]), am = new Function('h', 'asin', 'pow', 'degrees', `return ${M[1]};`);
      const air = h => am(h, Math.asin, Math.pow, x => x * 180 / Math.PI), sst = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
      const tint = h => { const k = Math.max(air(Math.min(1, Math.max(0.04, h))) - 1.387, 0), x = tau.map(t => Math.exp(-t * k)), L = 0.2126 * x[0] + 0.7152 * x[1] + 0.0722 * x[2]; return x.map(v => v / L); };
      const C = h => { const m = 1 - sst(-0.02, 0.06, h), D = +g[1] * Math.max(h, 0.06 + 0.04 * m) * Math.min(1, 0.35 + 1.5 * Math.max(h, 0)), W = nums(g[2]).map(v => D * v), A = nums(g[4]).map(v => +g[3] * v), t = tint(h);
        return W.map((w, i) => (w * (t[i] + (1 - t[i]) * m) + A[i]) / (w + A[i])); };
      for (const h of [0.72, 0.85, 1]) { const c = C(h); if (c.some(v => Math.abs(v - 1) > 2e-3)) bad('a high sun on the globe that is not white', `${c.map(v => v.toFixed(3))} at ${h}`); }
      for (const h of [0.06, 0.1, 0.2, 0.34]) { const c = C(h); if (!(c[0] > 1.01 && c[2] < 0.99)) bad('a low sun on the globe that is not warm', `${c.map(v => v.toFixed(3))} at ${h}`); }
      for (let h = -0.3; h <= 1; h += 0.01) { const c = C(h); if (c.some(v => Math.abs(v - 1) > 0.1)) { bad('a terminator painted in a band', `${c.map(v => v.toFixed(3))} at ${h.toFixed(2)}`); break; } }
      { const c = C(-0.1); if (c.some(v => Math.abs(v - 1) > 1e-3)) bad('a sun under the horizon that colours the ground', `${c.map(v => v.toFixed(3))} at -0.1`); } } }
'''
s=s.replace(a,b); open(P,'w').write(s); print('ok')
