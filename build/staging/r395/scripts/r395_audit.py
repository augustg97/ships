R='/Users/augustgweon/Ships/'; a=open(R+'build/staging/r395/audit.head.js').read()
def rep(t,x,y):
    assert t.count(x)==1,(t.count(x),x[:80]); return t.replace(x,y)
a=rep(a,"    /* ── A-STAYSAIL-ON (round 391)","""    /* ── A-SHADOW (round 395): EVERY SHADER OF THE SHIP STANDS IN THE SCENE'S SHADOWS, and what is not drawn throws none. The
       rendered half is after the loop. Until r395 the four ship shaders took no shadow map, and the depth plug of an open
       boat, which is not drawn, threw a shadow over her floor. */
    {
      const bad = new Map(); if (SHIPS_HULL.castShadows) SHIPS_HULL.castShadows(g);
      g.traverse(o => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { const k = o.userData.part ? o.userData.part.key : o.name || '?';
        if (m && m.colorWrite === false && o.castShadow) bad.set('a part that is not drawn and throws a shadow: ' + k, 1);
        if (!m || !m.isShaderMaterial || m.colorWrite === false) continue;
        const c = m.clone();
        if (!m.lights || !m.uniforms.directionalShadowMap || !c.lights || !c.uniforms.directionalShadowMap || !/shadowOn\\(/.test(m.fragmentShader)) bad.set('a shader that takes no shadow: ' + k, 1); } });
      if (!SHIPS_HULL.castShadows) say(v.id, 'a ship with no shadow rule', 'SHIPS_HULL.castShadows is missing');
      for (const k of bad.keys()) say(v.id, 'the shadow map', k);
    }
    /* ── A-STAYSAIL-ON (round 391)""")
a=rep(a,"      if (C > 0.90 * A || C < 0.15 * A) say(","""      /* A-SHADOW, rendered (round 395): the square under a light with a shadow map is as bright as without one (it does not shade
         itself), and a square set between it and the light darkens it. The blocker is drawn in the map and not in the frame. */
      const SH = (blocked, dir, at) => { if (!SHIPS_HULL.fitSun) return 0; const sc = new THREE.Scene(), me = new THREE.Mesh(geo, m), li = new THREE.DirectionalLight(0xffffff, 1); me.frustumCulled = false; me.receiveShadow = true; me.castShadow = true; sc.add(me, li, li.target);
        li.castShadow = true; li.shadow.mapSize.set(1024, 1024); SHIPS_HULL.fitSun(li, dir, V3(0, 0, 0), 6); SHIPS_HULL.setLight(dir);
        if (blocked) { const b = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false, depthWrite: false })); b.position.copy(dir).normalize().multiplyScalar(4); b.castShadow = true; b.frustumCulled = false; sc.add(b); }
        const c = new THREE.PerspectiveCamera(20, 1, 0.1, 100); c.position.copy(at); c.lookAt(0, 0, 0); const was = R.getRenderTarget(), ac = R.autoClear, au = R.shadowMap.autoUpdate; R.autoClear = true; R.shadowMap.autoUpdate = true; R.setRenderTarget(T); R.clear(); R.render(sc, c); R.readRenderTargetPixels(T, 0, 0, 64, 64, px); R.setRenderTarget(was); R.autoClear = ac; R.shadowMap.autoUpdate = au; if (li.shadow.map) li.shadow.map.dispose();
        let s = 0, n = 0; for (let i = 0; i < px.length; i += 4) { const j = i / 4, x = j % 64, y = (j - x) / 64; if (x < 26 || x > 37 || y < 26 || y > 37) continue; s += px[i] + px[i + 1] + px[i + 2]; n++; } return s / n / 3; };
      const P0 = SH(false, V3(1, 0.4, 0), V3(5, 0, 8.66)), P1 = SH(true, V3(1, 0.4, 0), V3(5, 0, 8.66));
      out.push(`${key} shadow ${P0.toFixed(1)} ${P1.toFixed(1)}`);
      if (Math.abs(P0 - A) > 0.03 * A) say('every ship', 'a surface that shades itself', `${key}: ${A.toFixed(0)} with no map, ${P0.toFixed(0)} under one`);
      if (P1 > 0.85 * P0 || P1 < 0.1 * P0) say('every ship', 'a surface no shadow falls on', `${key}: ${P0.toFixed(0)} in the sun, ${P1.toFixed(0)} behind a square that stops it`);
      if (C > 0.90 * A || C < 0.15 * A) say(""")
a=rep(a,"if (d.angleTo(key) > 8 * Math.PI / 180)","if (d.angleTo(key) > 1 * Math.PI / 180)")
a=rep(a,"within 8 degrees (the key light is 5.8 off the\n     sky's and the water's sun).","within one degree (8 until r395, when the key was 5.8 off\n     the sky's and the water's sun).")
a=rep(a,"  /* ── A-SKY (round 394)","""  /* A-SHADOW, the scenes (round 395): a scene that shows ONE ship close draws the sun's map about her. */
  { const T = async f => (await fetch('js/' + f + '.js', { cache: 'no-store' })).text(), ap = await T('app'), ps = await T('passage'), sw = await T('shipwright');
    if (!/renderer\\.shadowMap\\.enabled\\s*=\\s*(true|!0)/.test(ap) || !/psgShadow\\(\\)/.test(ap) || !/fitSun\\(PSG\\.sun/.test(ps)) say('passage.js', 'a close-up whose sun draws no shadow', 'the map is off, or is not laid about the ship');
    if (!/fitSun\\(SW\\.key/.test(sw)) say('shipwright.js', 'a key light whose map is not laid about the ship', 'no fitSun'); }
  /* ── A-SKY (round 394)""")
open(R+'Research/audit-hulls.js','w').write(a); open(R+'web/audit-hulls.js','w').write(a)
