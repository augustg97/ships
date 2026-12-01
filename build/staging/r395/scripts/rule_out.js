  /* ── A-SUN, rendered (round 394) ─────────────────────────────────────────────────────────────────────
     Each kind of ship shader is drawn on a square that faces +x, under a sun in front of it. Seen from 60 degrees to
     either side it is as bright (the light does not go round with the eye), the sun put behind it dims it, and a
     sail's back is dimmer than its face and not black. A deck that another deck covers is in shadow whatever the sun does and
     is passed over for one that is open. Then the scene's own light is the one the ship has, within one degree (8 until r395, when the key was 5.8 off
     the sky's and the water's sun). */
  if (typeof SW !== 'undefined' && SW.renderer && SHIPS_HULL.setLight) {
    const mats = new Map(), V3 = (x, y, z) => new THREE.Vector3(x, y, z), L = SHIPS_HULL.SHIP_LIGHT, keep = [L.uSun.value.x, L.uSun.value.y, L.uSun.value.z];
    for (const id of ['ship-of-the-line', 'azzam', 'titanic']) { const e = SW.layout.find(q => q.id === id); if (!e) continue;
      SHIPS_HULL.buildShip(e.v.hull, { fine: true }).traverse(o => { const m = o.material; if (!o.isMesh || !m || !m.isShaderMaterial || m.colorWrite === false) return;
        const k = m.fragmentShader.length + '/' + m.vertexShader.length; if (!mats.has(k) || (mats.get(k).m.uniforms.uCoverN && mats.get(k).m.uniforms.uCoverN.value > 0)) mats.set(k, { m, key: o.userData.part ? o.userData.part.key : '?' }); }); }
    const T = new THREE.WebGLRenderTarget(64, 64), px = new Uint8Array(64 * 64 * 4), R = SW.renderer;
    const geo = new THREE.PlaneGeometry(4, 4); geo.rotateY(Math.PI / 2);
    const shot = (m, sun, at) => { const sc = new THREE.Scene(), me = new THREE.Mesh(geo, m); me.frustumCulled = false; sc.add(me); const c = new THREE.PerspectiveCamera(20, 1, 0.1, 100); c.position.copy(at); c.lookAt(0, 0, 0);
      SHIPS_HULL.setLight(sun); const was = R.getRenderTarget(), sh = R.shadowMap.autoUpdate, ac = R.autoClear; R.shadowMap.autoUpdate = false; R.autoClear = true; R.setRenderTarget(T); R.clear(); R.render(sc, c); R.readRenderTargetPixels(T, 0, 0, 64, 64, px); R.setRenderTarget(was); R.shadowMap.autoUpdate = sh; R.autoClear = ac;
      let s = 0, n = 0; for (let i = 0; i < px.length; i += 4) { const j = i / 4, x = j % 64, y = (j - x) / 64; if (x < 26 || x > 37 || y < 26 || y > 37) continue; s += px[i] + px[i + 1] + px[i + 2]; n++; } return s / n / 3; };
    const a = Math.PI / 3, out = [];
    for (const { m, key } of mats.values()) {
      const A = shot(m, V3(1, 0.4, 0), V3(5, 0, 8.66)), B = shot(m, V3(1, 0.4, 0), V3(5, 0, -8.66)), C = shot(m, V3(-1, 0.4, 0), V3(5, 0, 8.66)), D = shot(m, V3(-1, 0.4, 0), V3(5, 0, -8.66));
      out.push(`${key} ${A.toFixed(1)} ${B.toFixed(1)} ${C.toFixed(1)} ${D.toFixed(1)}`);
      if (A < 4) { say('every ship', 'a shader that draws nothing in the test', `${key}: ${A.toFixed(1)}`); continue; }
      if (Math.abs(A - B) > 0.05 * Math.max(A, B) || Math.abs(C - D) > 0.08 * Math.max(C, D)) say('every ship', 'a light that goes round with the eye', `${key}: ${A.toFixed(0)} and ${B.toFixed(0)} from the two sides, ${C.toFixed(0)} and ${D.toFixed(0)} with the sun behind`);
      /* A-SHADOW, rendered (round 395): the square under a light with a shadow map is as bright as without one (it does not shade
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
      if (C > 0.90 * A || C < 0.15 * A) say('every ship', 'a surface with no shadowed side', `${key}: ${A.toFixed(0)} with the sun before it, ${C.toFixed(0)} with the sun behind it`);
    }
    if (mats.size < 4) say('every ship', 'a ship shader the test did not reach', `${mats.size} kinds`);
    window.__SUN_REPORT = out;
    SHIPS_HULL.setLight(V3(...keep));
    const key = SW.key.position.clone().sub(SW.key.target.position).normalize(), gu = SW.ground.material.uniforms.uSun.value.clone().normalize();
    for (const [n, d] of [["the ship's shaders", V3(...keep)], ['the water', gu], ['the sky', SW.sky.material.uniforms.uSun.value.clone().normalize()]])
      if (d.angleTo(key) > 1 * Math.PI / 180) say('shipwright', 'two suns in one scene', `${n}: ${(d.angleTo(key) * 180 / Math.PI).toFixed(1)} degrees from the key light`);
  } else say('every ship', 'a ship lit by no scene', 'SHIPS_HULL.setLight is missing');
  for (const f of ['app', 'battle', 'shipwright', 'yard']) { const s = await (await fetch('js/' + f + '.js', { cache: 'no-store' })).text();
    if (/\.render\(/.test(s) && !/setLight\(/.test(s)) say(f + '.js', 'a scene that draws ships and sets no sun', 'no setLight before its render'); }
  /* A-SHADOW, the scenes (round 395): a scene that shows ONE ship close draws the sun's map about her. */
  { const T = async f => (await fetch('js/' + f + '.js', { cache: 'no-store' })).text(), ap = await T('app'), ps = await T('passage'), sw = await T('shipwright');
    if (!/renderer\.shadowMap\.enabled\s*=\s*(true|!0)/.test(ap) || !/psgShadow\(\)/.test(ap) || !/fitSun\(PSG\.sun/.test(ps)) say('passage.js', 'a close-up whose sun draws no shadow', 'the map is off, or is not laid about the ship');
    if (!/fitSun\(SW\.key/.test(sw)) say('shipwright.js', 'a key light whose map is not laid about the ship', 'no fitSun'); }
  /* ── A-SKY (round 394): THE GLOBE'S PASS LEAVES THE SKY OF THE CLOSE-UP STANDING. A scene.background that is a colour makes
     three.js clear the colour buffer even with autoClear off, so the page's paper stood over the sea in every close-up. The
     pass that draws the globe over the near field's sky must take the background off first and put it back. */
  { const s = await (await fetch('js/app.js', { cache: 'no-store' })).text(), i = s.search(/NP\.sky\.visible\s*=\s*false/), j = s.search(/NP\.sky\.visible\s*=\s*true/), w = s.slice(i, j);
    const off = w.search(/scene\.background\s*=\s*null/), r = w.search(/\.render\(scene,\s*camera\)/);
    if (i < 0 || j < i || off < 0 || r < off || !/scene\.background\s*=\s*paperBg/.test(w.slice(r))) say('app.js', 'a sky painted out by the pass after it', 'the globe is drawn over the near sky with its background colour on'); }
