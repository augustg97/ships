import sys
S='/Users/augustgweon/Ships/build/staging/r397/'; s=open(S+'audit.head.js').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:60]); s=s.replace(a,b)
rep("""  /* ── A-SKY (round 394): THE GLOBE'S PASS""","""  /* ── A-FETCH (round 397): A BATTLE'S SEA IS ITS OWN WIND'S, ON ITS OWN WATER, AND ITS SHIPS RIDE IT. Every campaign day says what fetch and
     depth its wind had and the battle says how they were got; the table windSea makes of them holds the height it states, runs with the
     wind, and is no higher than that wind's full sea. No file but sea.js floats a hull, and none moves one by a sine of its own. Until
     r397 the Action drew the 7 m/s ocean sea on every day, in a strait a kilometre wide as in the Channel. */
  if (!SHIPS_SEA.windSea || !SHIPS_SEA.rideWater) say('sea.js', 'a battle on the ocean’s sea', 'windSea or rideWater is missing');
  else {
    const BL = (await (await fetch('data/battles.json', { cache: 'no-store' })).json()).battles;
    for (const b of BL) { if (!b.campaign || !b.campaign.length) continue;
      if (!b.seaProvenance) say(b.id, 'a fetch with no answer', 'seaProvenance is missing');
      for (const d of b.campaign) { const U = 0.836 * Math.pow(d.f, 1.5), to = (d.w + 180) * Math.PI / 180;
        if (!(d.fetch > 0 && d.fetch <= 800) || !(d.depth > 0)) { say(b.id, 'a fetch with no answer', `${d.d}: fetch ${d.fetch}, depth ${d.depth}`); continue; }
        const T = SHIPS_SEA.windSea(U, d.fetch * 1000, d.depth, to), H = 4 * Math.sqrt(T.reduce((q, w) => q + w[3] * w[3] / 2, 0));
        let ex = 0, ez = 0; T.forEach(w => { const e = w[3] * w[3], n = Math.hypot(w[0], w[1]); ex += e * w[0] / n; ez += e * w[1] / n; });
        const turn = Math.acos(Math.min(1, (ex * -Math.sin(to) + ez * Math.cos(to)) / Math.hypot(ex, ez))) * 180 / Math.PI;
        if (Math.abs(H - T.Hs) > 0.02 * T.Hs || H > 0.0289 * Math.max(0.25, U * U)) say(b.id, 'a sea its wind did not raise', `${d.d}: ${H.toFixed(2)} m from a table that states ${T.Hs.toFixed(2)}, the wind's full sea ${(0.0288 * U * U).toFixed(2)}`);
        if (!(turn < 15)) say(b.id, 'a sea that runs across its wind', `${d.d}: ${turn.toFixed(0)} degrees`); } }
    for (const f of ['app', 'battle', 'passage', 'shipwright', 'yard']) { const t = await (await fetch('js/' + f + '.js', { cache: 'no-store' })).text();
      if (/floatShip\\(/.test(t)) say(f + '.js', 'a hull floated outside rideWater', 'a call of floatShip');
      if (/position\\.y\\s*=\\s*Math\\.sin/.test(t)) say(f + '.js', 'a hull that rides a sine of its own', 'position.y = Math.sin'); }
    if (!/rideWater\\(/.test(await (await fetch('js/battle.js', { cache: 'no-store' })).text())) say('battle.js', 'a hull that rides a sine of its own', 'no rideWater');
    if (!/position\\.y\\s*=\\s*-\\(proto\\.userData\\.waterlineY/.test(await (await fetch('js/battle.js', { cache: 'no-store' })).text())) say('battle.js', 'a hull not floated on her marks', 'no waterlineY');
    if (SHIPS_BT.BT.ships && SHIPS_BT.BT.ships.length && SHIPS_BT.BT.ships.some(q => Math.abs(q.obj.children[0].position.y + (q.obj.children[0].userData.waterlineY || 0)) > 0.01)) say('battle.js', 'a hull not floated on her marks', 'the Action');
    if (SHIPS_BT.BT.sea) { const A = SHIPS_BT.BT.sea.material.uniforms, Z = SHIPS_BT.BT.seaBack.material.uniforms; for (const k of Object.keys(Z)) if (!A[k]) say('action', 'a uniform taken from another sea', k); if (A.uBack && A.uBack.value !== 0) say('action', 'the near sea stands at the far plane', 'uBack'); }
    if (!/uBack:\\s*{\\s*value:\\s*0\\s*}/.test(await (await fetch('js/battle.js', { cache: 'no-store' })).text())) say('action', 'a uniform taken from another sea', 'uBack');
    /* the rider, on both axes, on a battle's table and a wind's, near the middle of a mesh and where the mesh holds the long waves alone */
    let worst = 0, at = '';
    for (const sea of [7, SHIPS_SEA.windSea(12.3, 1e5, 27, 2.4)]) for (const along of ['x', 'z']) for (const r of [0, 900]) for (const yaw of [0, 0.7, 2.1, -1.3]) for (const t of [1, 22]) {
      const T = SHIPS_SEA.seaDrawn(sea, r, 0.02), o = new THREE.Object3D(); o.rotation.y = yaw;
      const q0 = SHIPS_SEA.rideWater(o, 31, -52, yaw, along, 3, t, sea, 0.2, 0.3, null, r, 0.02); o.position.set(31, q0.y, -52); o.updateMatrixWorld(true);
      for (const p of along === 'x' ? [[1.4, 0], [-1.4, 0], [0, 0.7], [0, -0.7]] : [[0, 1.4], [0, -1.4], [0.7, 0], [-0.7, 0]]) { const w = new THREE.Vector3(p[0], 0, p[1]).applyMatrix4(o.matrixWorld), q = SHIPS_SEA.restAt(w.x, w.z, t, T), e = Math.abs(SHIPS_SEA.seaAt(q.x, q.z, t, T).y - w.y); if (e > worst) { worst = e; at = `along ${along}, yaw ${yaw}, t ${t}, r ${r}`; } } }
    (window.__SUN_REPORT || []).push('rideWater ' + worst.toFixed(3));
    if (worst > 0.12) say('sea.js', 'a ship that floats on other water', `${worst.toFixed(2)} m from the surface at ${at}`);
    /* the mesh says truly how far apart its points stand, the mesh and the hull lose a wave by one law, and no pixel takes its normal from a vertex */
    for (const [n, m] of [['shipwright', typeof SW !== 'undefined' && SW.ground], ['close-up', SHIPS_PSG.PSG.sea], ['action', SHIPS_BT.BT.sea]]) { if (!m) continue;
      const u = m.material.uniforms.uMesh, P = m.geometry.attributes.position, I = m.geometry.index; if (!u) { say(n, 'a sea whose mesh draws waves it cannot hold', 'no uMesh'); continue; }
      let g = 0; for (let i = Math.floor(I.count / 2 / 3) * 3, e = Math.min(I.count, i + 6000); i + 2 < e; i += 3) for (const [a, b] of [[0, 1], [1, 2]]) { const x = I.getX(i + a), y = I.getX(i + b), rr = Math.max(Math.hypot(P.getX(x), P.getY(x)), Math.hypot(P.getX(y), P.getY(y))); g = Math.max(g, Math.min(Math.abs(Math.hypot(P.getX(x), P.getY(x)) - Math.hypot(P.getX(y), P.getY(y))) || 1e9, 1e9) / rr); }
      if (g < 1e8 && u.value < 0.9 * g) say(n, 'a sea whose mesh draws waves it cannot hold', `uMesh ${u.value.toFixed(4)}, the rings stand ${g.toFixed(4)} apart`); }
    for (const n of ['SEA_VERT.vert', 'SEA_FRAG.frag']) { const src = SHADERS[n], nums = t => (t.match(/\\d+\\.\\d+/g) || []).map(Number).sort().join(), m = /return (1\\.5 \\* sin[^;]+);/.exec(src), q = /return (1\\.5 \\* Math\\.sin[^;]+);/.exec(SHIPS_SEA.crestPhase ? SHIPS_SEA.crestPhase.toString() : '');
      if (!m || !q || [...new Set(nums(m[1]).split(','))].join() !== [...new Set(nums(q[1]).split(','))].join() || (src.match(/crestPhase\\(/g) || []).length < 2) say('sea.js', 'a hull and a mesh on two phases', n); }
    const V = SHADERS['SEA_VERT.vert'], G = SHADERS['SEA_FRAG.frag'];
    if (!/smoothstep\\(L \\/ 5\\.0, L \\/ 2\\.5, r \\* uMesh\\)/.test(V) || Math.abs(SHIPS_SEA.meshVis(100, 13, 0.02) - 1) > 1 || Math.abs(SHIPS_SEA.meshVis(100, 6, 0.02) - (() => { const k = Math.min(1, Math.max(0, (2 - 1.2) / 1.2)); return 1 - k * k * (3 - 2 * k); })()) > 1e-6) say('sea.js', 'a hull and a mesh that lose a wave by two laws', 'meshVis');
    if (/varying\\s+vec3\\s+vN|vCrest/.test(V + G)) say('SEA_FRAG', 'a wave read at a vertex', 'the swell’s normal or crest is a varying');
  }
  /* ── A-SKY (round 394): THE GLOBE'S PASS""")
open(sys.argv[1],'w').write(s)
