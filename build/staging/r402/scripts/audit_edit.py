t=open('/Users/augustgweon/Ships/build/staging/r402/head/audit-hulls.js').read()
a="  /* ── A-WHOLE (round 399)"; assert t.count(a)==1
R=r'''  /* ── A-GROUND (round 402): THE CLOSE-UP'S LAND IS ONE SURFACE, AND WHAT GROWS ON IT IS ITS CLIMATE'S. The interpolation is read out of the
     shader's text and run: it passes through its samples, its slope has no step at a texel's edge, its derivative is its own, and between
     four samples of sea there is no land. The sea, the land's vertices and the land's pixels all take it, and no texture unit's. The shore's
     triangles go on under the water, the detail is nothing at the shore, and the normal's east is the map's. The cover is run over five
     climates: rain forest is green and dark, desert is bright and red over green, the tree line is at 10 degrees and the snow line at 0 to 3, and
     cover goes by height. Until r402 every land was one grey-brown, its coast a staircase of the mesh, and a ridge was lit on its far side. */
  { const F = SHADERS['LAND_FRAG.frag'], VT = SHADERS['LAND_VERT.vert'], SE = SHADERS['SEA_FRAG.frag'], bad = (k, d) => say('LAND', k, d);
    const W = /vec4 rsW\(float f\)\s*\{\s*return 0\.5\s*\*\s*vec4\(([^;]+)\);/.exec(F), D = /vec4 rsD\(float f\)\s*\{\s*return 0\.5\s*\*\s*vec4\(([^;]+)\);/.exec(F);
    if (!W || !D) bad('ground with no surface of its own between samples', 'no rsW or rsD');
    else { const w = new Function('f', `return [${W[1]}].map(x=>x/2)`), d = new Function('f', `return [${D[1]}].map(x=>x/2)`), S = [3, 40, 11, 90, 25];
      const at = (i, f, g) => g(f).reduce((s, x, k) => s + x * S[i + k], 0);
      if (Math.abs(at(0, 0, w) - 40) > 1e-9 || Math.abs(at(0, 1, w) - 11) > 1e-9) bad("ground that does not pass through the map's samples", `${at(0, 0, w)} for 40`);
      if (Math.abs(at(0, 1, d) - at(1, 0, d)) > 1e-9) bad("ground with a crease at a texel's edge", `${at(0, 1, d)} and ${at(1, 0, d)}`);
      for (const f of [0.2, 0.5, 0.8]) if (Math.abs((at(0, f + 1e-5, w) - at(0, f - 1e-5, w)) / 2e-5 - at(0, f, d)) > 1e-3) bad("a slope that is not the ground's", `at ${f}`); }
    for (const [k, q] of [['LAND_FRAG', F], ['LAND_VERT', VT], ['SEA_FRAG', SE]]) {
      if (!/rasterElev\(/.test(q.replace(/vec4 rasterElev\(/, ''))) say(k, "a coast that is not the other surfaces' coast", 'does not take rasterElev');
      if (!/clamp\(dot\(X,\s*wy\),\s*lo,\s*hi\)/.test(q)) say(k, 'an island where the map has none', 'the surface is not kept between its four samples'); }
    if (!/float h = ldLand\(e, amp, m\);/.test(VT)) bad('a coast at the edges of the mesh', "a shore triangle is held at the sea's level");
    if (!/min\(amp,\s*1\.4\s*\*\s*e\)\s*\*\s*ldDetail/.test(VT)) bad("a wall along the water's edge", 'the detail is whole from the first metre');
    if (!/normalize\(vec3\(gE\s*\//.test(F)) bad('a ridge lit on its far side', '+X is west');
    for (const k of ['LAND_FRAG.frag', 'FRAG.frag']) if (!/groundCover\((?!vec2 ll, float)/.test(SHADERS[k])) say(k, 'land with no cover', 'does not take groundCover');
    const G = /vec3 groundCover\([^{]*\{([\s\S]*?)\n\}/.exec(F);
    if (!G) bad('land with no cover', 'no groundCover');
    else { const V = v => [].concat(v), vec3 = (...a) => a.length === 1 ? [a[0], a[0], a[0]] : a;
      const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
      const mix = (a, b, t) => Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * t) : a + (b - a) * t, mul = (a, k) => a.map(x => x * k);
      let src = G[1].replace(/\/\/.*$/gm, '').replace(/vec3 c = texture2D\([\s\S]*?\)\.rgb;/, 'let c = CL;').replace(/\b(float|vec3) (\w+) =/g, 'let $2 =')
        .replace(/(vec3\([^()]*\))\s*\*\s*\(([^()]*)\)/g, 'mul($1, $2)').replace(/woods\s*\*\s*\(([^()]*)\)/g, 'mul(woods, $1)')
        .replace(/ll\.y/g, 'LAT').replace(/\b(max|min|cos)\(/g, 'Math.$1(').replace(/\bc\.r\b/g, 'c[0]').replace(/\bc\.g\b/g, 'c[1]').replace(/\bc\.b\b/g, 'c[2]');
      let f = null; try { f = new Function('CL', 'LAT', 'z', 'slope', 'n1', 'n2', 'uMonth', 'vec3', 'smoothstep', 'mix', 'mul', src); } catch (e) { bad('a cover the audit cannot run', String(e)); }
      if (f) { const at = (MI, Tw, Tc, z = 0, mo = 6.5, lat = 0.8) => f([Math.sqrt(MI / 2.25), (Tw + 20) / 60, (Tc + 50) / 85], lat, z, 0, 0.5, 0.5, mo, vec3, smoothstep, mix, mul);
        const lum = c => 0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2], rf = at(1.8, 28, 26), ds = at(0.03, 34, 20), md = at(0.7, 25, 11), tn = at(1.0, 7, -15), ic = at(1.0, -4, -30), hi = at(1.2, 20, 8, 5200), wi = at(1.2, 18, -12, 0, 0.5);
        if (!(rf[1] > 1.3 * rf[0] && lum(rf) < 0.08)) bad('rain forest that is not dark and green', rf.map(x => x.toFixed(3)).join(' '));
        if (!(ds[0] > 1.15 * ds[1] && ds[1] > 1.2 * ds[2] && lum(ds) > 0.18)) bad('a desert that is not bright and red', ds.map(x => x.toFixed(3)).join(' '));
        if (!(lum(md) > 1.1 * lum(rf) && lum(md) < 0.6 * lum(ds))) bad('a summer-dry hill that is forest or desert', md.map(x => x.toFixed(3)).join(' '));
        if (!(lum(at(1.2, 12.5, 0)) < 0.75 * lum(tn))) bad('no tree line at a warmest month of 10 degrees', `${lum(at(1.2, 12.5, 0)).toFixed(3)} and ${lum(tn).toFixed(3)}`);
        for (const [n, c] of [['a warmest month of -4', ic], ['a hill of 5,200 m', hi], ['a January of -12', wi]]) if (!(lum(c) > 0.4)) bad('no snow where the climate has it', `${n}: ${lum(c).toFixed(3)}`);
        if (!(lum(at(1.2, 18, -12)) < 0.2)) bad('snow in July', 'a July of 18 degrees'); } }
  }
'''
t=t.replace(a,R+a); open('/Users/augustgweon/Ships/build/staging/r402/tree/audit-hulls.js','w').write(t)
