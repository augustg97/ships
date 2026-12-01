# r398: from head/ to tree/. Every replacement asserted; re-runnable.
import json,math,sys
S='/Users/augustgweon/Ships/build/staging/r398/'
def go(src,dst,reps):
    s=open(S+'head/'+src).read()
    for a,b in reps:
        assert s.count(a)==1,(src,s.count(a),a[:80]); s=s.replace(a,b)
    open(S+'tree/'+dst,'w').write(s)
# ── the water
go('SEA_FRAG.frag.glsl','shaders/SEA_FRAG.frag.glsl',[
("""const int MAX_WAKES = 6;
""","""#ifndef WAKES
#define WAKES 6                /* r398: the Action defines more: a fleet is forty hulls and each of them makes a wake */
#endif
const int MAX_WAKES = WAKES;
#ifdef WAKE_HUB
uniform vec3 uWakeHub;         // the grid's corner and one over its breadth
uniform sampler2D uWakeGrid;   // 64 cells square, the four hulls whose wakes can reach each (index + 1)
uniform sampler2D uWakeTab;    // a column to a hull: her pose, her body
#endif
"""),
("""  float r1 = fbm(rp + vec2(drift, drift * 0.4));
  float r2 = fbm(rp * 2.9 - vec2(drift * 1.7, 0.0));
  float rippleFade""","""  float rippleFade"""),
("""  vec3 N = normalize(wn + vec3((r1 - 0.5) * rs, 0.0, (r2 - 0.5) * rs));
""","""  /* r398: noise is taken only where something of it reaches the pixel. Each of these five was taken at every pixel and
     multiplied by nought over most of the sea; what is drawn is the same to a level in 255. */
  vec3 N = wn;
  if (rs > 0.0) N = normalize(wn + vec3((fbm(rp + vec2(drift, drift * 0.4)) - 0.5) * rs, 0.0, (fbm(rp * 2.9 - vec2(drift * 1.7, 0.0)) - 0.5) * rs));
"""),
("""  float facet = 0.55 + 0.45 * fbm(vP.xz * 1.9 + vec2(drift * 2.2, 0.0));
  col += vec3(1.0, 0.955, 0.86) * spec * (1.6 * facet) * fres * 4.0 * vis;
""","""  float glit = spec * 6.4 * fres * vis;
  if (glit > 2e-5) col += vec3(1.0, 0.955, 0.86) * glit * (0.55 + 0.45 * fbm(vP.xz * 1.9 + vec2(drift * 2.2, 0.0)));
"""),
("""  float patchN = (fbm((vRest + uDrift) * 0.055 + vec2(drift * 0.10, 0.0)) - 0.485) / 0.123;
""",""),
("""  float patchSeen = 1.0 - smoothstep(0.5, 2.0, 0.055 * fr);
""","""  float patchSeen = 1.0 - smoothstep(0.5, 2.0, 0.055 * fr);
  float patchN = patchSeen > 0.0 ? (fbm((vRest + uDrift) * 0.055 + vec2(drift * 0.10, 0.0)) - 0.485) / 0.123 : 0.0;
"""),
("""  for (int i = 0; i < MAX_WAKES; i++) {
    if (i >= uWakeN) break;
""","""#ifdef WAKE_HUB
  /* r398: a fleet's forty wakes are looked up on a grid laid over it, so a pixel asks for the four that can reach it and no others */
  vec2 wg = (vP.xz - uWakeHub.xy) * uWakeHub.z;
  if (wg.x > 0.0 && wg.x < 1.0 && wg.y > 0.0 && wg.y < 1.0) {
    vec4 id = texture2D(uWakeGrid, wg) * 255.0;
    for (int k = 0; k < 4; k++) {
      float n = k == 0 ? id.x : (k == 1 ? id.y : (k == 2 ? id.z : id.w));
      if (n < 0.5) break;
      float cx = (n - 0.5) / float(MAX_WAKES);
      vec4 wp = texture2D(uWakeTab, vec2(cx, 0.25)), wb = texture2D(uWakeTab, vec2(cx, 0.75));
      w += shipWake(vP.xz - wp.xy, wp.zw, wb.x, wb.y, wb.z, dist, drift);
    }
  }
#else
  for (int i = 0; i < MAX_WAKES; i++) {
    if (i >= uWakeN) break;
    vec2 wr = vP.xz - uWakePose[i].xy;
    if (dot(wr, wr) > uWakeBody[i].w) continue;        // r398: w is the square of how far from her any of it can reach (SHIPS_SEA.wakeReach2)
"""),
("""                  uWakeBody[i].x, uWakeBody[i].y, uWakeBody[i].z, dist, drift);
  }
""","""                  uWakeBody[i].x, uWakeBody[i].y, uWakeBody[i].z, dist, drift);
  }
#endif
"""),
("""  float streak = fbm(vP.xz * 0.9 + vec2(drift * 1.2, 0.0));
  float streakFade = 1.0 - smoothstep(uRip * 0.35, uRip * 1.2, dist);
  float foam = (over > 0.0 ? tail : 1.0 - tail) * mix(0.485, smoothstep(0.36, 0.62, streak), streakFade);
""","""  float streakFade = 1.0 - smoothstep(uRip * 0.35, uRip * 1.2, dist);
  float foam = over > 0.0 ? tail : 1.0 - tail;
  if (foam > 2e-5) foam *= streakFade > 0.0 ? mix(0.485, smoothstep(0.36, 0.62, fbm(vP.xz * 0.9 + vec2(drift * 1.2, 0.0))), streakFade) : 0.485;
"""),
])
# ── the Action
go('battle.js','js/battle.js',[
("  curMs: 0, curTo: 0, anc: [],\n","  curMs: 0, curTo: 0, anc: [], way: 0, over: new THREE.Vector2(),\n"),
("  BT.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));\n","""  BT.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  BT.renderer.shadowMap.enabled = true; BT.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
"""),
("  BT.scene.add(sun); BT.sun = sun;\n","""  BT.scene.add(sun); BT.sun = sun;
  /* r398: the sun's shadows, over as much of the fleet as the eye is near: the map's radius is the eye's range from the fleet, so
     one texel of it is about one pixel there (fitSun, in btFrame). They fall on the ships and on the water. */
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); BT.scene.add(sun.target); BT.sunDir = SUN;
"""),
("300, 288, 6371000), new THREE.ShaderMaterial({\n    vertexShader: SEA_VERT, fragmentShader: SEA_FRAG,\n","300, 288, 6371000), new window.SHIPS_HULL.ShipMaterial({\n    vertexShader: SEA_VERT, fragmentShader: SEA_FRAG, defines: { WAKES: BT_WAKES, WAKE_HUB: 1 },\n"),
("uBack: { value: 0 },   // the two seas","uBack: { value: 0 }, uDrift: { value: BT.over },\n                uWakePose: { value: Array.from({ length: BT_WAKES }, () => new THREE.Vector4()) }, uWakeBody: { value: Array.from({ length: BT_WAKES }, () => new THREE.Vector4()) }, uWakeN: { value: 0 }, uWakeHub: { value: new THREE.Vector3() }, uWakeGrid: { value: new THREE.DataTexture(new Uint8Array(64 * 64 * 4), 64, 64) }, uWakeTab: { value: new THREE.DataTexture(new Float32Array(BT_WAKES * 2 * 4), BT_WAKES, 2, THREE.RGBAFormat, THREE.FloatType) },   // the two seas"),
("  BT.sea.rotation.x = -Math.PI / 2; BT.sea.frustumCulled = false;\n","  BT.sea.rotation.x = -Math.PI / 2; BT.sea.frustumCulled = false; BT.sea.receiveShadow = true;\n"),
("new THREE.Mesh(BT.sea.geometry, new THREE.ShaderMaterial({ vertexShader: SEA_VERT, fragmentShader: SEA_FRAG,\n","new THREE.Mesh(BT.sea.geometry, new window.SHIPS_HULL.ShipMaterial({ vertexShader: SEA_VERT, fragmentShader: SEA_FRAG, defines: { WAKES: BT_WAKES, WAKE_HUB: 1 },\n"),
("BT.seaBack.renderOrder = 3; BT.seaBack.visible = false;\n","BT.seaBack.renderOrder = 3; BT.seaBack.visible = false; BT.seaBack.receiveShadow = true;\n"),
("function btInit() {\n","""const BT_WAKES = 48;                                  // the hulls of the largest fleet staged whose wakes the water carries (two fleets: Salamis 56, the 48 nearest)
function btInit() {
"""),
("    const proto = window.SHIPS_HULL.buildShip(ves.hull, { furled: !!F.furled });\n","    const proto = window.SHIPS_HULL.buildShip(ves.hull, { furled: !!F.furled });\n    window.SHIPS_HULL.castShadows(proto);              // r398: a clone keeps the flags\n"),
("  BT.anc = Array.isArray(d.anc) ? d.anc : [];\n","""  BT.anc = Array.isArray(d.anc) ? d.anc : [];
  BT.over.set(0, 0);
"""),
("  document.getElementById('btGauge').textContent = BT.gauge;\n","""  /* r398: THE FLEET IS UNDER WAY. The frame goes with it at the rate the record gives (`way`, knots made good between this day's
     position and the next, wayProvenance), along its course, or at what its slowest ship can do on that course if that is less. */
  const hd0 = BT.fleetHd * Math.PI / 180;
  let rw0 = (BT.fleetHd - d.w) % 360; if (rw0 > 180) rw0 -= 360; if (rw0 < -180) rw0 += 360;
  BT.way = Math.max(0, Math.min((d.way || 0) * KN, ...BT.ships.map(s => polarSpeed(s.P, BT.tws, rw0) * KN)));
  BT.faced = BT.spec.fleets.some(F => F.face);
  BT.wayX = -Math.sin(hd0) * BT.way; BT.wayZ = Math.cos(hd0) * BT.way;
  document.getElementById('btGauge').textContent = BT.gauge;
"""),
("function btPlace(snap) {\n","""/* r398: how deep two hulls, each a rectangle on its own heading, stand in one another: metres, or nothing. Ships in company keep
   half a beam of clear water. */
function btFoul(a, ah, b, bh) {
  const dx = b.tx - a.tx, dz = b.tz - a.tz, gap = (a.beam + b.beam) / 4;
  if (Math.hypot(dx, dz) > (a.loa + b.loa) / 2 + gap + 1) return 0;
  let m = 1e9;
  for (const h of [ah, ah + Math.PI / 2, bh, bh + Math.PI / 2]) {
    const ux = -Math.sin(h), uz = Math.cos(h);
    const r = (s, q) => Math.abs(ux * -Math.sin(q) + uz * Math.cos(q)) * s.loa / 2 + Math.abs(ux * Math.cos(q) + uz * Math.sin(q)) * s.beam / 2;
    m = Math.min(m, r(a, ah) + r(b, bh) + gap - Math.abs(dx * ux + dz * uz));
  }
  return Math.max(0, m);
}

function btPlace(snap) {
  const set = [];                          // the hulls that have their water already
"""),
("    if (snap) { s.x = s.tx; s.z = s.tz; s.hd = h + s.face; }\n","""    /* r398: TWO SHIPS DO NOT LIE IN THE SAME WATER. A line pressed back off a shore put up to a score of hulls on one point (98 pairs of
       one hull inside another at Myeongnyang); a ship whose berth is taken has the nearest one that is afloat and clear. */
    const lies = btLies(s, h + s.face), x0 = s.tx, z0 = s.tz;
    const clear = () => !set.some(q => btFoul(s, lies, q.s, q.h) > 0) && (!BT.shoreGrid || btElevLocal(s.tx, s.tz) <= -2.0);
    for (let r = 4; r <= 900 && !clear(); r += 4) {
      const n = Math.max(8, Math.round(r * 0.8));
      for (let k = 0; k < n; k++) { const a = h + Math.PI * (1 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 2 / n);      // from right astern outward, either side
        s.tx = x0 - Math.sin(a) * r; s.tz = z0 + Math.cos(a) * r; if (clear()) break; }
      if (!clear()) { s.tx = x0; s.tz = z0; }
    }
    set.push({ s, h: lies });
    if (snap) { s.x = s.tx; s.z = s.tz; s.hd = btLies(s, h + s.face); s.spd = s.thru = BT.way * Math.max(0, Math.cos(s.hd - h)); }
"""),
("/* elevation under a LOCAL point, from","""/* r398: a heading she can lie on. A ship with nothing but sails, put head to the wind, falls to the nearer limb of her beat; one
   with oars or an engine lies as she is put. */
function btLies(s, want) {
  let rw = (want * 180 / Math.PI - BT.wind) % 360;
  if (rw > 180) rw -= 360; if (rw < -180) rw += 360;
  return polarSpeed(s.P, BT.tws, rw) > 0 ? want : (BT.wind + (rw < 0 ? -1 : 1) * polarBeat(s.P, BT.tws)) * Math.PI / 180;
}

/* elevation under a LOCAL point, from"""),
("  BT.ships.forEach(s => {\n    /* the record can say","""  /* the water goes by a fleet under way: the waves are the sea's, and the frame is the fleet's */
  BT.over.x += BT.wayX * dt; BT.over.y += BT.wayZ * dt;
  const strX = -Math.sin(BT.curTo) * BT.curMs, strZ = Math.cos(BT.curTo) * BT.curMs, hd0 = BT.fleetHd * Math.PI / 180;

  BT.ships.forEach(s => {
    /* the record can say"""),
("""    const dx = s.tx - s.x, dz = s.tz - s.z;
    if (!anchored) {
      let want = Math.atan2(-dx, dz);      // compass bearing of a local vector: x is WEST
      let rw = (want - fromWind) * 180 / Math.PI;
      while (rw > 180) rw -= 360;
      while (rw < -180) rw += 360;
      if (polarSpeed(s.P, BT.tws, rw) <= 0)
        want = fromWind + (rw < 0 ? -1 : 1) * polarBeat(s.P, BT.tws) * Math.PI / 180;
      let e = want - s.hd;
""","""    /* r398: A SHIP ON HER STATION HAS A COURSE. Until this round the helm was the bearing of a point she was already standing on,
       and her way was multiplied by nought: forty ships under full sail lay stopped. What she wants through the water is the fleet's
       own way, and what closes her station, less what the stream carries her. A ship ahead of her station lets the fleet come up;
       she does not turn back for it. With nothing wanted she lies as the fleet lies. */
    const dx = s.tx - s.x, dz = s.tz - s.z, dist = Math.hypot(dx, dz);
    let wantKn = 0;
    if (!anchored) {
      const close = dist > 1 ? polarSpeed(s.P, BT.tws, 90) * KN * Math.min(1, dist / 40) / dist : 0;
      let vx = dx * close, vz = dz * close;
      const ahead = -Math.sin(hd0) * vx + Math.cos(hd0) * vz;
      if (BT.way > 0 && ahead < -0.75 * BT.way) { const cut = -0.75 * BT.way - ahead; vx += -Math.sin(hd0) * cut; vz += Math.cos(hd0) * cut; }
      vx += BT.wayX - strX; vz += BT.wayZ - strZ;
      wantKn = Math.hypot(vx, vz) / KN;
      /* a fleet that meets another bow to bow keeps its bows there: with oars she backs water or rows to hold her place, at
         six tenths of her pace astern (class), and turns only when she is sixty metres out of it */
      const backs = BT.faced && dist < 60 && polarSpeed(s.P, BT.tws, 0) > 0;
      if (backs) wantKn = Math.max(-0.6 * polarSpeed(s.P, BT.tws, 0), (-Math.sin(hd0 + s.face) * vx + Math.cos(hd0 + s.face) * vz) / KN);
      const want = btLies(s, !backs && wantKn > 0.1 ? Math.atan2(-vx, vz) : hd0 + s.face);      // compass bearing of a local vector: x is WEST
      let e = want - s.hd;
"""),
("""      s.spd += (0 - s.spd) * Math.min(1, dt * 0.6);
""","""      s.spd += (0 - s.spd) * Math.min(1, dt * 0.6);
      s.thru = BT.curMs * Math.cos(s.hd - BT.curTo + Math.PI);          // the stream goes by a ship at anchor
"""),
("""      const kn = polarSpeed(s.P, BT.tws, rel);
      s.spd += (kn * KN - s.spd) * Math.min(1, dt * 0.4);
      const dist = Math.hypot(dx, dz);
      const drive = dist < 40 ? dist / 40 : 1;
""","""      const kn = Math.min(wantKn, polarSpeed(s.P, BT.tws, rel));
      s.spd += (kn * KN - s.spd) * Math.min(1, dt * 0.4);
      s.thru = s.spd;
"""),
("""      const nx = s.x - Math.sin(s.hd) * s.spd * drive * dt - Math.sin(BT.curTo) * BT.curMs * dt;
      const nz = s.z + Math.cos(s.hd) * s.spd * drive * dt + Math.cos(BT.curTo) * BT.curMs * dt;
""","""      const nx = s.x + (-Math.sin(s.hd) * s.spd + strX - BT.wayX) * dt;
      const nz = s.z + (Math.cos(s.hd) * s.spd + strZ - BT.wayZ) * dt;
"""),
("BT.t, BT.waves, s.beam, s.draught, null, off, BT.mesh);","BT.t, BT.waves, s.beam, s.draught, BT.over, off, BT.mesh);"),
("    o.rotateZ(heel);\n","""    o.rotateZ(heel);
    s.off = off;
"""),
("  btStepSmoke(dt, windTo);\n","""  /* r398: every hull's wake, nearest first; a ship's way through the water, so one lying to an anchor in a stream has one too */
  const U = BT.sea.material.uniforms;
  const W = BT.ships.filter(s => s.thru > 0.08).sort((a, b) => a.off - b.off).slice(0, BT_WAKES);
  W.forEach((s, i) => { U.uWakePose.value[i].set(s.x, s.z, -Math.sin(s.hd), Math.cos(s.hd)); U.uWakeBody.value[i].set(s.loa, s.beam, s.thru / KN, SHIPS_SEA.wakeReach2(s.loa, s.beam, s.thru / KN)); });
  U.uWakeN.value = W.length;
  if (W.length) {
    const R2 = W.map((s, i) => Math.sqrt(U.uWakeBody.value[i].w)), lo = [1e9, 1e9], hi = [-1e9, -1e9];
    W.forEach((s, i) => { [s.x, s.z].forEach((c, k) => { lo[k] = Math.min(lo[k], c - R2[i]); hi[k] = Math.max(hi[k], c + R2[i]); }); });
    const size = Math.max(hi[0] - lo[0], hi[1] - lo[1]) + 1, cell = size / 64, G = U.uWakeGrid.value.image.data, T = U.uWakeTab.value.image.data;
    G.fill(0); U.uWakeHub.value.set(lo[0], lo[1], 1 / size);
    W.forEach((s, i) => {
      const P = U.uWakePose.value[i], Q = U.uWakeBody.value[i], reach = Math.sqrt(Q.w), m = cell * 0.75;
      T.set([P.x, P.y, P.z, P.w], i * 4); T.set([Q.x, Q.y, Q.z, 0], (BT_WAKES + i) * 4);
      const c0 = Math.max(0, Math.floor((s.x - reach - lo[0]) / cell)), c1 = Math.min(63, Math.floor((s.x + reach - lo[0]) / cell));
      const r0 = Math.max(0, Math.floor((s.z - reach - lo[1]) / cell)), r1 = Math.min(63, Math.floor((s.z + reach - lo[1]) / cell));
      const len = Math.max(Q.x * 0.5, Q.x * 6 * Math.min(1.5, Math.max(0.25, Q.z / 16)));
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const dx = lo[0] + (c + 0.5) * cell - s.x, dz = lo[1] + (r + 0.5) * cell - s.z, al = -(dx * P.z + dz * P.w), ac = Math.abs(-dx * P.w + dz * P.z);
        if (al > len + m || al < -Q.x / 2 - Q.y - m || ac > Math.max(0, al + Q.x / 2) * 0.3536 + Q.y * 1.7 + m * 1.4) continue;      // shipWake's own bounds, and a cell's half-diagonal
        for (let k = (r * 64 + c) * 4, e = k + 4; k < e; k++) if (!G[k]) { G[k] = i + 1; break; }
      }
    });
    U.uWakeGrid.value.needsUpdate = U.uWakeTab.value.needsUpdate = true;
  } else U.uWakeHub.value.set(0, 0, 0);
  U.uRip.value = SHIPS_SEA.rippleRange(BT.cam, BT.renderer.domElement.height);   // the law every other view of the sea keeps; until r398 this one stood at 3000 m whatever the screen

  btStepSmoke(dt, windTo);
"""),
("  window.SHIPS_HULL.setLight(BT.sun.position);   // r394\n","""  window.SHIPS_HULL.fitSun(BT.sun, BT.sunDir, new THREE.Vector3(0, 12, 0), Math.max(60, Math.min(1500, BT.dist * 0.6)));   // r398
  /* the map is drawn again when a ship has moved or the eye has come nearer, and not for the same scene twice */
  const key = [BT.spec.id, BT.day, BT.t, BT.dist, BT.ships.length, BT.shoreReady, BT.ships.reduce((q, s) => q + s.x + s.z, 0)].join();
  BT.renderer.shadowMap.autoUpdate = false;
  if (key !== BT.shadowKey) { BT.shadowKey = key; BT.renderer.shadowMap.needsUpdate = true; }
  window.SHIPS_HULL.setLight(BT.sunDir);   // r394
"""),
])
go('sea.js','js/sea.js',[
("function seaWaveUniform(wind) {\n","/* r398: no water farther from a hull than this (squared) is touched by her wake: shipWake's own length, and the wedge's half-breadth at the end of it */\nfunction wakeReach2(loa, beam, kn) {\n  const len = loa * 6 * Math.min(1.5, Math.max(0.25, kn / 16)), a = Math.max(len, loa), b = (a + loa / 2) * 0.3536 + beam * 1.7;\n  return a * a + b * b;\n}\nfunction seaWaveUniform(wind) {\n"),
("rideWater,","rideWater, wakeReach2,"),
])
go('passage.js','js/passage.js',[("u.uWakeBody.value[i].set(s.loa, s.beam, s.kn, 0);","u.uWakeBody.value[i].set(s.loa, s.beam, s.kn, SHIPS_SEA.wakeReach2(s.loa, s.beam, s.kn));")])
# ── the page's type, every token that stands on paper at 4.5 to 1 or better on the darkest ground it is used on
go('styles.css','css/styles.css',[
("  --ink-faint:#7b8990;\n","  --ink-faint:#57656c;    /* r398: 4.76 on the darkest ground it stands on; #7b8990 was 2.85 to 3.4 */\n"),
("  --brass:#8a6820;\n","  --brass:#785918;        /* r398: 5.1 on the darkest; #8a6820 was 4.2 */\n"),
(".era:hover{background:#0b2233}\n.era.on{background:#0f2e42}\n",".era:hover{background:#f1ebdd}\n.era.on{background:#f3e8cd}   /* r398: the last grounds of the dark palette, and dark type stood on them (2.0 to 1) */\n"),
("background:linear-gradient(#04101a,#020609);","background:var(--abyss);"),
("line-height:1.7;color:#cdc6b3}","line-height:1.7;color:#33424b}"),
("z-index:65;background:rgba(7,21,34,.95);","z-index:65;background:var(--panel-solid);"),
("color:rgba(107,120,127,.85)","color:var(--ink-faint)"),
])
# ── the record: the way the Armada made, day by day
B=json.load(open(S+'head/battles.json')); b=[x for x in B['battles'] if x['id']=='armada'][0]; C=b['campaign']
def day(d): n,m=d.split(); return int(n)+(31 if m=='Aug' else 0)
for i,d in enumerate(C):
    j=min(i,len(C)-2); p,n=C[j],C[j+1]
    nm=60*math.hypot(n['lat']-p['lat'],(n['lon']-p['lon'])*math.cos(math.radians(p['lat'])))
    d['way']=round(nm/24/(day(n['d'])-day(p['d'])),1)
for d in C:
    if d['d']=='7 Aug': d['way']=0      # lying in Calais Roads
b['wayProvenance']="DERIVED: distance between this day's position and the next over the days between (the last day keeps the one before). 7 Aug: at anchor in Calais Roads, 0."
open(S+'battles.json','w').write(json.dumps(B,ensure_ascii=False,separators=(',',':')))
print([(d['d'],d['way']) for d in C])
