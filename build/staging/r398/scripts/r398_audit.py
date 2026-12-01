S='/Users/augustgweon/Ships/build/staging/r398/'; s=open(S+'head/audit-hulls.js').read()
over=open(S+'scripts/over.js').read(); con=open(S+'scripts/contrast.js').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:60]); s=s.replace(a,b)
hit=over[over.index('const hit='):over.index(' const run=')]
rep("  /* ── A-FETCH (round 397):","""  /* ── A-INK (round 398): TYPE STANDS AT 4.5 TO 1 ON ITS GROUND (WCAG 2, small text). Every text in the page, shown or not, its colour over its
     grounds composited up its ancestors; type on the canvas is not measured, nor type made transparent on purpose. Until r398 the
     selected era was gold and grey on navy, the last of the dark palette, and 40 kinds of text were under the mark. */
  { const T = """+con[con.index('(() =>'):].strip()+""";
    for (const k in T) if (T[k][0] > 1.001 && T[k][0] < 4.5) say('styles.css', 'type that cannot be read on its ground', `${T[k][0]} to 1: ${k} "${T[k][4]}"`);
    const R = getComputedStyle(document.documentElement), tok = n => R.getPropertyValue(n).trim();
    const lum = h => { const f = [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
    for (const n of ['--ink', '--ink-dim', '--ink-faint', '--brass', '--verdigris']) { const r = (lum('#ece4d0') + .05) / (lum(tok(n)) + .05); if (r < 4.5) say('styles.css', 'type that cannot be read on its ground', `${n} ${tok(n)} is ${r.toFixed(2)} to 1 on a chosen row`); } }
  /* ── A-FLEET (round 398): A FLEET IS UNDER WAY AND EVERY SHIP IN IT HAS HER OWN WATER. On every day of every campaign no two hulls stand in
     one another and none lies on land; a ship on her station still points where she did after five seconds; a fleet with way on leaves a
     wake from each hull that has any, in the water's own frame; and the ships throw shadows. Until r398, 98 pairs of hulls at Myeongnyang
     lay one inside the other, and every ship on her station swung to the north and lay stopped under full sail. */
  if (SHIPS_BT.btOpen && APP.battles) {
    const B = SHIPS_BT.BT; """+hit+"""
    for (const b of APP.battles.battles.filter(q => q.campaign && q.fleets)) {
      SHIPS_BT.btOpen(b); for (let i = 0; i < 400 && b.shore && !(B.shoreReady && B.shoreGrid && B.shoreFor); i++) await new Promise(r => setTimeout(r, 25));
      await new Promise(r => setTimeout(r, 1500));
      if (!B.sun.castShadow || !B.sea.receiveShadow || !B.ships.every(s => { let c = false; s.obj.traverse(o => { if (o.isMesh && o.castShadow) c = true; }); return c; })) say(b.id, 'a fleet with no shadows', 'castShadow');
      for (let d = 0; d < b.campaign.length; d++) { SHIPS_BT.btGoDay(d); let n = 0, w = 0, dry = 0;
        B.ships.forEach((s, i) => { if (SHIPS_BT.btElevLocal(s.x, s.z) > -1.9) dry++; for (let j = 0; j < i; j++) { const q = hit(s, B.ships[j]); if (q > 0.3) { n++; w = Math.max(w, q); } } });
        if (n) say(b.id, 'two hulls in one water', `${b.campaign[d].d}: ${n} pairs, the worst ${w.toFixed(1)} m`);
        if (dry) say(b.id, 'a ship on land', `${b.campaign[d].d}: ${dry}`);
        if (d % 3 && !b.campaign[d].ck) continue;                       // the helm, on every third day and every day with a stream
        const h0 = B.ships.map(s => s.hd), on = B.on; B.on = true; const keep = B.renderer.render; B.renderer.render = () => {};
        try { for (let k = 0; k < 50; k++) SHIPS_BT.btFrame(0, 0.1); } finally { B.renderer.render = keep; B.on = on; }
        const sw = B.ships.filter((s, i) => Math.abs(Math.atan2(Math.sin(s.hd - h0[i]), Math.cos(s.hd - h0[i]))) > 0.6).length;
        if (sw) say(b.id, 'a ship that leaves her course on her station', `${b.campaign[d].d}: ${sw} ships`);
        const under = B.ships.filter(s => s.thru > 0.08).length, U = B.sea.material.uniforms;
        if ((b.campaign[d].way || 0) > 0.3 && B.way > 0.15 && B.ships.filter(q => q.thru > 0.7 * B.way).length < B.ships.length / 2) say(b.id, 'a fleet that lies stopped under sail', b.campaign[d].d);
        if (!U.uWakeN || U.uWakeN.value !== Math.min(under, U.uWakePose.value.length)) say(b.id, 'a ship with no wake', `${b.campaign[d].d}: ${under} under way`);
        else for (let i = 0; i < U.uWakeN.value; i++) { const P = U.uWakePose.value[i], Q = U.uWakeBody.value[i], s = B.ships.find(q => Math.hypot(q.x - P.x, q.z - P.y) < 0.01), f = s && new THREE.Vector3(0, 0, 1).applyQuaternion(s.obj.quaternion);
          if (!s || f.x * P.z + f.z * P.w < 0.95) { say(b.id, 'a wake that is not behind its ship', b.campaign[d].d); break; }
          if (Q.w < Q.x * Q.x) { say(b.id, 'a wake cut short', `${Math.sqrt(Math.max(0, Q.w)).toFixed(0)} m for a ship of ${Q.x}`); break; } }
        if (!B.over) say(b.id, 'water that does not go by a fleet under way', 'no drift'); else if (Math.abs(B.over.length() - B.way * 5) > 0.06 * Math.max(1, B.way * 5)) say(b.id, 'water that does not go by a fleet under way', `${b.campaign[d].d}: ${B.over.length().toFixed(1)} m in 5 s at ${B.way.toFixed(2)} m/s`); } }
    if (!B.sea.material.uniforms.uWakeGrid) say('action', 'a ship with no wake', 'no grid');
    SHIPS_BT.btClose();
    for (const [n, m] of [['close-up', SHIPS_PSG.PSG.sea], ['action', B.sea]]) if (m && m.material.uniforms.uWakeBody && !/wakeReach2/.test(await (await fetch('js/' + (n === 'action' ? 'battle' : 'passage') + '.js', { cache: 'no-store' })).text())) say(n, 'a wake cut short', 'uWakeBody.w is not wakeReach2');
  }
  /* ── A-FETCH (round 397):""")
open(S+'tree/audit-hulls.js','w').write(s)
