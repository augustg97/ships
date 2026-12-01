    /* ── A-SUN (round 394): ONE SUN, THE SCENE'S, IN THE WORLD'S FRAME ────────────────────────────────────
       Every ShaderMaterial of a ship that colours anything takes the three SHIP_LIGHT uniforms themselves, so no
       part can keep a sun of its own. Until r394 each carried a constant in the eye's frame. The rendered half of
       the rule is after the loop. */
    {
      const bad = new Map(); let seen = 0;
      g.traverse(o => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { if (!m || !m.isShaderMaterial || m.colorWrite === false) continue; seen++;
        const L = SHIPS_HULL.SHIP_LIGHT, k = o.userData.part ? o.userData.part.key : o.name || '?';
        if (!L || ['uSun', 'uUp', 'uLightK'].some(n => !m.uniforms[n] || m.uniforms[n].value !== L[n].value || m.clone().uniforms[n].value !== L[n].value)) bad.set(k, (bad.get(k) || 0) + 1); } });
      if (!seen) say(v.id, 'a ship with no shader to judge', 'A-SUN found none');
      for (const [k, n] of bad) say(v.id, 'a part with a sun of its own', `${k}: ${n} material${n > 1 ? 's' : ''} not on SHIP_LIGHT`);
    }
