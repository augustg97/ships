import sys
t=open('/Users/augustgweon/Ships/build/staging/r400/head/audit-hulls.js').read()
a="  /* ── A-WHOLE (round 399)"; assert t.count(a)==1
R=r'''  /* ── A-WAKE (round 400): A WAKE'S WAVES OBEY THE DISPERSION OF DEEP WATER, AND THEY ARE WAVES. The phase the shader draws is evaluated here from
     the shader's own text at points over the wedge, for both families, and differentiated: a wave that stands still in the ship's frame has
     kx^2 = k0 |k|, and the gradient the normal is built on is that derivative. A wave shorter than two pixels is not drawn; what is not drawn is
     kept as roughness; the waves go into the normal and not into the paint; foam on the stem is the bow wave's size. Until r400 the sign before
     m was a plus, every crest was bent forward, and all of it was white on a flat sea. */
  { const S = SHADERS['SEA_FRAG.frag'], at = S.indexOf('float shipWake('), W = at < 0 ? '' : S.slice(at, S.indexOf('void main', at)), pull = r => (r.exec(W) || [])[1];
    const PH = pull(/float ph\s*=\s*([^;]+);/), G = pull(/vec2\s+g\s*=\s*([^;]+);/), SE = /float seen\s*=\s*1\.0\s*-\s*smoothstep\(([\d.]+),\s*([\d.]+),\s*length\(/.exec(W);
    if (!PH || !G) say('SEA_FRAG', 'a wake drawn without its dispersion', 'no phase and gradient of both families in shipWake');
    else {
      const ph = new Function('kx', 'sec', 'mc', 't', 'f', 'return ' + PH.replace(/\(f == 0 \? [^)]*\)/, '0')), k0 = 0.2;
      const gr = new Function('k0', 'sec', 't', 'dir', 'side', 'return ' + G);
      for (const f of [0, 1]) { let worst = 0, off = 0;
        const psi = (x, y) => { const m = y / x, d = Math.sqrt(1 - 8 * m * m), t = f ? (1 + d) / (4 * m) : (1 - d) / (4 * m); return ph(k0 * x, Math.sqrt(1 + t * t), m, t, f); };
        for (const x of [20, 100, 400]) for (const m of [0.05, 0.12, 0.2, 0.28, 0.33]) { const y = m * x, h = 1e-3, kx = (psi(x + h, y) - psi(x - h, y)) / (2 * h), ky = (psi(x, y + h) - psi(x, y - h)) / (2 * h);
          worst = Math.max(worst, Math.abs(kx * kx / (k0 * Math.hypot(kx, ky)) - 1));
          const d = Math.sqrt(1 - 8 * m * m), t = f ? (1 + d) / (4 * m) : (1 - d) / (4 * m), s = Math.sqrt(1 + t * t);
          off = Math.max(off, Math.abs(gr(k0, s, t, -1, 0) - kx) + Math.abs(gr(k0, s, t, 0, 1) - ky)); }
        if (worst > 0.01) say('SEA_FRAG', 'a wake that breaks the dispersion', `${f ? 'divergent' : 'transverse'}: kx^2 against k0 |k| is out by ${(100 * worst).toFixed(0)} per cent`);
        if (off > 0.01) say('SEA_FRAG', 'a wake lit by another wave than is drawn', `${f ? 'divergent' : 'transverse'}: the gradient is out by ${off.toFixed(3)} /m`); }
      if (!SE || +SE[2] > Math.PI) say('SEA_FRAG', 'a wake wave drawn finer than the pixels', 'a wave is drawn until its phase turns ' + (SE ? SE[2] : 'without limit') + ' rad a pixel; two pixels a wave is 3.14');
      if (!/slope\s*\+=\s*g\s*\/\s*k\s*\*\s*st\s*\*\s*seen/.test(W) || !/wn\s*=\s*normalize\(wn\s*-\s*vec3\(wakeS\.x/.test(S)) say('SEA_FRAG', 'a wake that is paint', "the waves' slope does not reach the water's normal");
      if (!/lost\s*\+=\s*0\.5\s*\*\s*st\s*\*\s*st\s*\*\s*\(1\.0\s*-\s*seen\s*\*\s*seen\)/.test(W)) say('SEA_FRAG', 'a wake whose lost slope is forgotten', 'the waves a pixel is too wide for are not kept as roughness');
      if ((S.match(/wakeS,\s*lost,\s*air\)/g) || []).length < 2) say('SEA_FRAG', 'a view whose wakes make no waves', 'the fleet and the close-up do not both gather the slope');
      const zb = pull(/zb\s*=\s*([^;]+?)\s*,\s*xb/); if (!zb || !/k0/.test(zb)) say('SEA_FRAG', 'a bow wave that does not scale with speed', zb || 'no height in shipWake');
    } }
'''
open(sys.argv[1],'w').write(t.replace(a,R+a))
