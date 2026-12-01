p='/Users/augustgweon/Ships/build/staging/r396/scripts/r396_audit.py'; s=open(p).read()
rule = r'''
rep("""  /* ── A-SKY (round 394): THE GLOBE'S PASS""","""  /* ── A-RIDE (round 396): A SHIP AT SEA RIDES THE WATER DRAWN UNDER HER. A short narrow boat is put on the close-up's sea, which has drifted,
     at several headings; the water at her bow, her stern and her two sides must be at her own level there. Until r396 the drift was left
     out, her axis was 90 degrees out and her pitch was drawn as a roll; the dugout's shadow stood off her hull. */
  if (!SHIPS_PSG.rideSea || !SHIPS_SEA.restAt) say('passage.js', 'a ship that floats on other water', 'rideSea is missing');
  else { const P = SHIPS_PSG.PSG, was = P.sea, D = { x: 1234.5, y: -777.25 }; let worst = 0, at = '';
    P.sea = { material: { uniforms: { uDrift: { value: D } } } };
    try { for (const yaw of [0, 0.7, 2.1, -1.3, 3.0]) for (const t of [1, 7.3, 22]) { const o = new THREE.Object3D(); o.rotation.order = 'YXZ'; o.rotation.y = yaw;
      const r = SHIPS_PSG.rideSea(o, 31, -52, yaw, 3, t, 7, 0.2, 0.3); o.position.set(31, r.y, -52); o.updateMatrixWorld(true);
      for (const [x, z] of [[0, 2], [0, -2], [1, 0], [-1, 0]]) { const w = new THREE.Vector3(x, 0, z).applyMatrix4(o.matrixWorld), q = SHIPS_SEA.restAt(w.x + D.x, w.z + D.y, t, 7), e = Math.abs(SHIPS_SEA.seaAt(q.x, q.z, t, 7).y - w.y); if (e > worst) { worst = e; at = `yaw ${yaw}, t ${t}, ${x} across and ${z} along`; } } } } finally { P.sea = was; }
    (window.__SUN_REPORT || []).push('ride ' + worst.toFixed(3));
    if (worst > 0.12) say('passage.js', 'a ship that floats on other water', `${worst.toFixed(2)} m from the surface at ${at}`); }
  /* ── A-SKY (round 394): THE GLOBE'S PASS""")
'''
a="open(R+'Research/audit-hulls.js','w')"; assert s.count(a)==1
open(p,'w').write(s.replace(a,rule.lstrip('\n')+a))
