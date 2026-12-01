    /* ── A-SHADOW (round 395): EVERY SHADER OF THE SHIP STANDS IN THE SCENE'S SHADOWS, and what is not drawn throws none. The
       rendered half is after the loop. Until r395 the four ship shaders took no shadow map, and the depth plug of an open
       boat, which is not drawn, threw a shadow over her floor. */
    {
      const bad = new Map(); if (SHIPS_HULL.castShadows) SHIPS_HULL.castShadows(g);
      g.traverse(o => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { const k = o.userData.part ? o.userData.part.key : o.name || '?';
        if (m && m.colorWrite === false && o.castShadow) bad.set('a part that is not drawn and throws a shadow: ' + k, 1);
        if (!m || !m.isShaderMaterial || m.colorWrite === false) continue;
        const c = m.clone();
        if (!m.lights || !m.uniforms.directionalShadowMap || !c.lights || !c.uniforms.directionalShadowMap || !/shadowOn\(/.test(m.fragmentShader)) bad.set('a shader that takes no shadow: ' + k, 1); } });
      if (!SHIPS_HULL.castShadows) say(v.id, 'a ship with no shadow rule', 'SHIPS_HULL.castShadows is missing');
      for (const k of bad.keys()) say(v.id, 'the shadow map', k);
    }
