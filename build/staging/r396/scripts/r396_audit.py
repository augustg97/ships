R='/Users/augustgweon/Ships/'
s=open(R+'build/staging/r396/audit.head.js').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:60]); s=s.replace(a,b)
rep("""'no fitSun'); }
""","""'no fitSun');
    /* r396: the water takes that map too. One material of the sea is drawn level under a light from overhead: with no blocker it is as
       bright as with the map off, and a square between it and the light must dim it. Looked at from above, where what the surface
       reflects of the sky is least. */
    const W0 = typeof SW !== 'undefined' && SW.ground && SW.ground.material;
    if (!W0 || !W0.lights || !SW.ground.receiveShadow || !/shadowOn\\(/.test(W0.fragmentShader)) say('shipwright.js', 'water that takes no shadow', 'the sea of the Shipwright');
    else { const R = SW.renderer, T2 = new THREE.WebGLRenderTarget(64, 64), px = new Uint8Array(64 * 64 * 4), geo = new THREE.PlaneGeometry(8, 8), dir = new THREE.Vector3(0.1, 1, 0.1);
      const m = W0.clone(); m.uniforms.uWind.value = 1; m.uniforms.uWave.value = SHIPS_SEA.seaWaveUniform(0).map(w => (w.w = 0.001, w)); m.uniforms.uCam.value = new THREE.Vector3(0, 12, 0.01);
      const one = (map, block) => { const sc = new THREE.Scene(), me = new THREE.Mesh(geo, m), li = new THREE.DirectionalLight(0xffffff, 1); me.rotation.x = -Math.PI / 2; me.frustumCulled = false; me.receiveShadow = map; sc.add(me, li, li.target);
        li.castShadow = map; li.shadow.mapSize.set(512, 512); SHIPS_HULL.fitSun(li, dir, new THREE.Vector3(0, 0, 0), 8);
        if (block) { const b = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false, depthWrite: false })); b.rotation.x = -Math.PI / 2; b.position.y = 3; b.castShadow = true; b.frustumCulled = false; sc.add(b); }
        const c = new THREE.PerspectiveCamera(20, 1, 0.1, 100); c.position.set(0, 12, 0.01); c.lookAt(0, 0, 0); const was = R.getRenderTarget(), ac = R.autoClear, au = R.shadowMap.autoUpdate; R.autoClear = true; R.shadowMap.autoUpdate = true; R.setRenderTarget(T2); R.clear(); R.render(sc, c); R.readRenderTargetPixels(T2, 0, 0, 64, 64, px); R.setRenderTarget(was); R.autoClear = ac; R.shadowMap.autoUpdate = au; if (li.shadow.map) li.shadow.map.dispose();
        let q = 0, n = 0; for (let y = 26; y < 38; y++) for (let x = 26; x < 38; x++) { const i = (y * 64 + x) * 4; q += px[i] + px[i + 1] + px[i + 2]; n++; } return q / n / 3; };
      const a = one(false, false), b = one(true, false), c = one(true, true); (window.__SUN_REPORT || []).push(`water ${a.toFixed(1)} ${b.toFixed(1)} ${c.toFixed(1)}`);
      if (a < 2 || Math.abs(a - b) > 0.04 * a) say('shipwright.js', 'water that shades itself', `${a.toFixed(1)} with no map, ${b.toFixed(1)} under one`);
      if (c > 0.85 * b) say('shipwright.js', 'water no shadow falls on', `${b.toFixed(1)} in the sun, ${c.toFixed(1)} behind a square that stops it`); }
    if (!/new window\\.SHIPS_HULL\\.ShipMaterial/.test(ps)) say('passage.js', 'water that takes no shadow', 'the sea of the close-up'); }
  /* A-SHORE-ONE (round 396): THE ACTION'S WATER AND LAND DIVIDE THE PIXELS BY ONE RASTER. Two discs whose rings do not match cross wherever
     low land is within a swell of the sea, and until r396 the depth test drew streaks of sea over Flanders. And no cell of a shore is
     water that the sea does not reach: closeBasins run again raises none. */
  { const bt = await (await fetch('js/battle.js', { cache: 'no-store' })).text(), L = SHADERS['BT_LAND_FRAG.frag'], S = SHADERS['SEA_FRAG.frag'];
    if (!/uHasDepth\\s*>\\s*1\\.5/.test(S) || !/uHasDepth\\.value\\s*=\\s*2/.test(bt)) say('battle.js', 'a sea drawn over the land', 'the Action’s water does not read the shore');
    if (!/eF\\s*<=\\s*0\\.0\\s*&&\\s*vE\\s*</.test(L)) say('battle.js', 'a land drawn over the sea', 'the Action’s ground does not read the shore');
    if (!SHIPS_BT.closeBasins) say('battle.js', 'a polder drawn as sea', 'closeBasins is missing');
    const d = SHADERS['DECK_FRAG.frag']; if ((d.match(/lineCov\\(d(Seam|Butt)/g) || []).length < 2) say('DECK_FRAG', 'a seam read at one point of the pixel', 'lineCov is not used on both'); }
""")
rep("""          if (!B.shoreGrid || B.shoreFor !== b.id)
""","""          /* r396: what is left under 0 is joined to the open sea */
          if (B.shoreGrid && B.shoreFor === b.id && SHIPS_BT.closeBasins) { const n = SHIPS_BT.closeBasins(Float32Array.from(B.shoreGrid), B.shoreW, B.shoreH, b, b.shore, new Uint8Array(B.shoreGrid.length * 4)); if (n) say(b.id, 'a polder drawn as sea', n + ' cells at or under 0 that the sea does not reach'); }
          if (!B.shoreGrid || B.shoreFor !== b.id)
""")
open(R+'Research/audit-hulls.js','w').write(s); open(R+'web/audit-hulls.js','w').write(s)
