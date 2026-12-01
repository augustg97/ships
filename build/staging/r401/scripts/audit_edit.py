t=open('/Users/augustgweon/Ships/build/staging/r401/head/audit-hulls.js').read()
a="  /* ── A-WHOLE (round 399)"; assert t.count(a)==1
R=r'''  /* ── A-GLITTER (round 401): THE SUN ON THE WATER IS THE SEA'S OWN SLOPES, AND THERE IS ONE SKY AND ONE AIR. The lobe is read out of the shader's text
     and integrated over the hemisphere: the facets' areas projected on the sea add up to the sea (Cox and Munk's is a normal distribution), and
     its width is their measured slope. It has its own Fresnel, at the facet and not at the water. What the water reflects is the sky that is
     drawn, and all of it; the water, the near land and the Action's shore end in that sky's horizon by one law, and three.js's fog is that law at
     5 km. Sand has the sea beside it. Until r401 the glitter was a power of a cosine times 0.02, the water had a sky half as bright as the
     dome, the far sea was a dark band under the horizon, and the polders of Flanders were a desert. */
  { const S = SHADERS['SEA_FRAG.frag'], pull = r => (r.exec(S) || [])[1], bad = (k, d) => say('SEA_FRAG', k, d);
    const V = /s2all\s*=\s*([\d.]+)\s*\+\s*([\d.]+)\s*\*\s*uWind/.exec(S), GL = pull(/float glit\s*=\s*F\s*\*\s*([^;]+);/);
    if (!V || Math.abs(+V[1] - 0.003) > 2e-4 || Math.abs(+V[2] - 0.00512) > 3e-4) bad('a glitter that is not as wide as the sea is rough', V ? V[0] : 'no measured slope');
    if (!GL) bad('a glitter with no slopes in it', 'no lobe of facets');
    else { const f = new Function('exp', 's2', 't2', 'nh', 'mv', 'g', 'return ' + GL);
      for (const s2 of [0.01, 0.04, 0.12]) { let I = 0; const n = 4000; for (let i = 0; i < n; i++) { const b = (i + 0.5) / n * Math.PI / 2, c = Math.cos(b), t2 = Math.tan(b) ** 2;
          I += f(Math.exp, s2, t2, c, 0.5, { x: 0, y: 0 }) * 2 * c * 2 * Math.PI * Math.sin(b) * (Math.PI / 2 / n) ; }
        if (Math.abs(I - 1) > 0.02) bad('a glitter whose facets do not add up to the sea', `${I.toFixed(3)} at a slope of ${s2}`); } }
    if (!/F\s*=\s*0\.02\s*\+\s*0\.98\s*\*\s*pow\(1\.0\s*-\s*clamp\(dot\(V,\s*Hv\)/.test(S)) bad("a glitter that is reflected at the water's angle", "Fresnel is not the facet's");
    if (!/s2\s*=\s*min\([^;]*s2all\s*-\s*shownS[^;]*\+\s*lost/.test(S)) bad('a roughness that counts a wave twice or not at all', 's2 is not the sea less what is drawn and the wakes lost');
    if (!/vec3 sky\s*=\s*skyClear\(/.test(S) || !/mix\(body,\s*sky,\s*fres\)/.test(S)) bad('water that reflects another sky', 'not skyClear, or not all that Fresnel returns');
    if (!/vec3 col\s*=\s*skyClear\(/.test(SHADERS['SKY_FRAG.frag'])) say('SKY_FRAG', 'a dome that is not the sky the water reflects', 'no skyClear');
    for (const k of ['SEA_FRAG.frag', 'LAND_FRAG.frag', 'BT_LAND_FRAG.frag']) { const q = SHADERS[k].replace(/float haze\([^}]*\}/, '');
      if (!/mix\([^;]*skyClear\(0\.0\)[^;]*haze\(dist\)\)/.test(q) || /exp\(-\s*dist|uFogD|HORIZON_C/.test(q)) say(k, 'a surface with an atmosphere of its own', "not the sky's horizon by haze()"); }
    const hz = +(/haze\(float dist\)\s*\{\s*return 1\.0\s*-\s*exp\(-dist\s*\/\s*([\d.]+)\)/.exec(S) || [])[1], Q = SHIPS_BT.BT && SHIPS_BT.BT.scene && SHIPS_BT.BT.scene.fog;
    if (Q && !(Math.abs(Math.exp(-((5000 * Q.density) ** 2)) - Math.exp(-5000 / hz)) < 0.01)) say('the Action', 'spars that fade by another air than the sea', `at 5 km ${Math.exp(-((5000 * Q.density) ** 2)).toFixed(2)} is left of them, and ${Math.exp(-5000 / hz).toFixed(2)} of the water`);
    if (!/col\s*=\s*mix\(uShoreC,\s*col,[^;]*\bby\b/.test(SHADERS['BT_LAND_FRAG.frag'])) say('BT_LAND_FRAG', 'sand with no sea beside it', 'the beach is laid by height alone'); }
'''
t=t.replace(a,R+a); open('/Users/augustgweon/Ships/build/staging/r401/tree/audit-hulls.js','w').write(t)
