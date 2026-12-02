R='/Users/augustgweon/Ships/build/staging/r403/'
t=open(R+'head/audit-hulls.js').read()
a="  /* ── A-GROUND (round 402)"; assert t.count(a)==1
rule=r'''  /* ── A-SUNTINT (round 403): THE SUN'S COLOUR IS ITS HEIGHT'S, AND ONE LAW GIVES IT EVERYWHERE. The air mass is read out of the shaders'
     text and run against Kasten and Young's table (1989), within a hundredth. The lamps' colour in passage.js is the shaders' at six heights,
     white from 46 degrees up, and red low down. Every shader of the ship colours its sun by uSunC, the sky, the water and the land take the
     sky of that sun, the glitter comes through the same air, and the key light has no step as the sun sets. Until r403 the sun was one
     colour at every height, and it was put out in one step at 3.4 degrees. */
  { const SK = SHADERS['SKY_FRAG.frag'], bad = (k, d) => say('ATMO', k, d);
    const T = /const vec3 SUN_TAU = vec3\(([^)]*)\);/.exec(SK), M = /float airMass\(float h\)\s*\{\s*return ([^;]+);/.exec(SK), W = /airMass\(clamp\(h, ([\d.]+), 1\.0\)\) - ([\d.]+)/.exec(SK);
    if (!T || !M || !W) bad('a sun of one colour', 'no SUN_TAU, airMass or sunTint');
    else { const tau = T[1].split(',').map(Number), am = new Function('h', 'asin', 'pow', 'degrees', `return ${M[1]};`);
      const m = h => am(h, Math.asin, Math.pow, x => x * 180 / Math.PI);
      for (const [d, ky] of [[30, 1.995], [10, 5.60], [5, 10.32], [0, 38.09]]) { const g = m(Math.sin(d * Math.PI / 180)); if (Math.abs(g / ky - 1) > 0.01) bad('a sun reddened through the wrong air', `${g.toFixed(3)} air masses at ${d} degrees for ${ky}`); }
      const tint = h => { const k = Math.max(m(Math.min(1, Math.max(+W[1], h))) - +W[2], 0), x = tau.map(t => Math.exp(-t * k)), l = 0.2126 * x[0] + 0.7152 * x[1] + 0.0722 * x[2]; return x.map(v => v / l); };
      const js = (typeof SHIPS_PSG !== 'undefined' && SHIPS_PSG.sunTint) || null;
      if (!js) say('passage.js', 'lamps of another colour than the sky', 'no sunTint');
      for (const h of [0.03, 0.06, 0.15, 0.3, 0.5, 0.72, 0.95]) { const g = tint(h);
        if (js) { const j = js(h); if (g.some((v, i) => Math.abs(v - j[i]) > 1e-3)) say('passage.js', 'lamps of another colour than the sky', `${j.map(v => v.toFixed(3))} for ${g.map(v => v.toFixed(3))} at ${h}`); }
        if (h >= 0.72 && g.some(v => Math.abs(v - 1) > 2e-3)) bad('a high sun that is not white', `${g.map(v => v.toFixed(3))} at ${h}`); }
      const lo = tint(0.06); if (!(lo[0] > 1.4 && lo[2] < 0.5)) bad('a setting sun that is not red', `${lo.map(v => v.toFixed(2))} at 3.4 degrees`); }
    const L = SHADERS['HULL_FRAG.frag'];
    if (!/SUN_K \* uLightK\.x \* sunOn\(N\) \* sunVis \* uSunC\)/.test(L)) say('LIGHT', 'a ship lit by a sun of one colour', 'shipLit does not take uSunC');
    for (const k of ['HULL_FRAG.frag', 'DECK_FRAG.frag', 'STEEL_FRAG.frag']) if (!/uSunC \* spec \* lam/.test(SHADERS[k])) say(k, 'a white sheen in a red light', 'spec without uSunC');
    if (!/E0 = SUN_K \* uLightK\.x \* sunOn\(N\) \* sunVis \* uSunC/.test(SHADERS['SAIL_FRAG.frag']) || !/E1 = SUN_K \* uLightK\.x \* sunOn\(-N\) \* sunVis \* uSunC/.test(SHADERS['SAIL_FRAG.frag'])) say('SAIL_FRAG', 'canvas lit by a sun of one colour', 'E0 or E1 without uSunC');
    if (typeof SHIPS_HULL !== 'undefined' && !(SHIPS_HULL.SHIP_LIGHT && SHIPS_HULL.SHIP_LIGHT.uSunC)) say('hull.js', 'a ship lit by a sun of one colour', 'SHIP_LIGHT has no uSunC');
    if (!/skyLit\(h, cosA, L\)/.test(SK) || !/tint \* beam \* \(1\.0 - smoothstep/.test(SK)) bad('a sky that does not know where the sun is', 'SKY_FRAG takes no skyLit or draws no disc');
    const SE = SHADERS['SEA_FRAG.frag'];
    if (!/vec3 sky = skyLit\(/.test(SE) || !/mix\(col, skyLit\(0\.0, dot\(-V, L\), L\), haze\(dist\)\)/.test(SE)) say('SEA_FRAG', 'water that reflects another sky', 'no skyLit');
    if (!/exp\(-SUN_TAU \* airMass\(/.test(SE)) say('SEA_FRAG', 'a glitter through other air', 'not SUN_TAU and airMass');
    if (!/skyLit\(0\.0, dot\(normalize\(vP - uCam\), L\), L\)/.test(SHADERS['LAND_FRAG.frag']) || !/mix\(sunTint\(L\.y\), vec3\(1\.0\), moonlit\(L\.y\)\)/.test(SHADERS['LAND_FRAG.frag'])) say('LAND_FRAG', 'land under another sun', 'no skyLit or sunTint');
    const kk = (typeof SHIPS_PSG !== 'undefined' && SHIPS_PSG.keyK) || null;
    if (!kk) say('passage.js', 'a sun put out in one step', 'no keyK');
    else { let w = 0, at = 0; for (let h = -0.2; h < 0.3; h += 0.001) { const d = Math.abs(kk(h + 0.001) - kk(h)); if (d > w) { w = d; at = h; } }
      if (w > 0.02) say('passage.js', 'a sun put out in one step', `the key moves ${w.toFixed(3)} in a thousandth at ${at.toFixed(3)}`); } }

'''
t=t.replace(a,rule+a)
# r401's rules named skyClear; the sky the water reflects is now skyLit, which is skyClear in the light of the sun at its height
for x,y in [(r"if (!/vec3 sky\s*=\s*skyClear\(/.test(S)", r"if (!/vec3 sky\s*=\s*sky(Clear|Lit)\(/.test(S)"),
            (r"if (!/vec3 col\s*=\s*skyClear\(/.test(SHADERS['SKY_FRAG.frag']))", r"if (!/vec3 col\s*=\s*sky(Clear|Lit)\(/.test(SHADERS['SKY_FRAG.frag']))"),
            (r"if (!/mix\([^;]*skyClear\(0\.0\)[^;]*haze\(dist\)\)/.test(q)", r"if (!/mix\([^;]*sky(Clear\(0\.0\)|Lit\(0\.0,)[^;]*haze\(dist\)\)/.test(q)")]:
    assert t.count(x)==1,x; t=t.replace(x,y)
open(R+'proj/web/audit-hulls.js','w').write(t)
