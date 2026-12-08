/* battle.js — THE ACTION: a fleet engagement from the water, not from orbit.
 *
 * The globe shows a campaign as a chessboard, which is honest about what a globe can show: at
 * any zoom that fits the Channel, two fleets four miles apart are the same pixel. This view
 * drops the camera to the sea and runs the same day at TRUE SCALE — ships of their real length,
 * at their real separation, moving at the speed their own polar diagram says they can make in
 * the wind the commander wrote down.
 *
 * ── THE SHIPS ARE NOT ANIMATED. THEY ARE SAILED. ───────────────────────────────────────
 * There is no keyframed path here and no tactical AI. Each ship holds a station in its fleet's
 * formation and steers for it; its speed comes from the routing engine's OWN compiled polar —
 * compilePolar and polarSpeed, the functions that cross oceans — evaluated at the angle
 * between its heading and the day's wind. So a ship inside her beat gate stops, one with the
 * wind on the quarter flies, and the
 * fleet to leeward genuinely cannot get back up to the fleet to windward. That last fact is the
 * whole of 1588 and nobody had to author it.
 *
 * Because the polar is shared with the router, a change there shows up here. That is the point:
 * one model of how a ship moves, used everywhere, rather than a plausible-looking second one.
 */
'use strict';

const BT = {
  on: false, renderer: null, scene: null, cam: null, sea: null,
  ships: [], day: 0, t: 0, playing: true, lon: 0.6, lat: 0.10, dist: 900, eye: 26,
  tgt: null, tgtXZ: [0, 0],                            // r421: the camera's subject (btTarget)
  spec: null, wind: 225, force: 5, smoke: null, sp: [], mats: [],
  land: null, shoreReady: false, shoreFor: null, shoreGrid: null,
  shoreW: 0, shoreH: 0, shoreB: null, dayLonR: 0, dayLatR: 0,
  wideGrid: null, wideW: 0, wideH: 0, wideB: null,      // r407: the wide patch (shore.wide), drawn outside the fine one
  curMs: 0, curTo: 0, anc: [], moor: [], room: {}, way: 0, over: new THREE.Vector2(),
  sunDir: new THREE.Vector3(0.5, 0.72, 0.42).normalize(), keyDir: new THREE.Vector3(0.5, 0.72, 0.42).normalize(), hemi: null, sunK: 1, skyK: 1, tint: new THREE.Vector3(1, 1, 1),
};

/* ── ⚠ THE FRAME IS (x = WEST, z = NORTH), RIGHT-HANDED — AND IT USED TO BE A MIRROR ──────
   Until round 83 this file mapped a compass bearing θ to (x, z) = (sin θ, cos θ): east on +x,
   north on +z, y up — the LEFT-handed geographic frame psgFrame's own warning names, "a
   mirrored world that agrees with itself, which is the hardest kind to see." With nothing but
   fleets and wind in the scene the mirror was invisible: every relationship the record states
   (who is upwind, the range, the course) held true in the reflection. The day a real coastline
   arrived it stopped being invisible — a mirrored Salamis puts Aigaleo on the wrong hand of
   the strait, and the view directly contradicts the campaign board one tab over.
   So the frame is now the project's own: +X WEST, +Z NORTH (LAND_VERT states the same), and a
   bearing θ maps to (-sin θ, cos θ). Every conversion between compass and local space below
   carries the flip; the holder yaw is -hd for the same reason. */

/* ── polar: the ROUTER'S model, not a second one ────────────────────────────────────────
   Until round 50 this file kept its own interpolator over polar.curve times a linear force
   scale — no beat gate, no oar floor, no engine rule — so a galley staged here would have
   had her crew wind-scaled: the same B9 fault route.js was cured of in round 48, alive in a
   second consumer. There is no second model now. Each fleet's polar is compiled once at
   open by route.js's own compilePolar, and every frame asks route.js's polarSpeed — floor,
   beat gate and engine rule included by construction, and a change to the model shows up
   here without anyone remembering this file exists.
   ⚠ LOAD ORDER: route.js loads AFTER this file, so its globals may only be touched at
   runtime — btOpen and later — never at parse time. And this file must never DECLARE a
   function named polarSpeed: classic scripts share one global scope and the last file to
   load wins silently. That overwrite has already happened here once, the other way. */

const BT_WAKES = 48;                                  // the hulls of the largest fleet staged whose wakes the water carries (two fleets: Salamis 56, the 48 nearest)
const BT_WLIT = /[?&]wlit=0\b/.test(location.search) ? 0 : 1;   // r463: the water lit by the hour (SEA_FRAG litW, define WLIT); ?wlit=0 draws r462's, for the A/B
function btInit() {
  if (BT.renderer) return;
  const cv = document.getElementById('btCanvas');
  BT.renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
  BT.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  BT.renderer.shadowMap.enabled = true; BT.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  BT.scene = new THREE.Scene();
  /* ── A SKY, AND FOG THE SAME COLOUR AS ITS HORIZON ──────────────────────────────────
     Without this the sea ends in a hard black line and the whole view reads as a diorama on a
     table. The dome is a gradient from overcast zenith to a pale, hazy horizon; the fog is set
     to that same horizon colour, so distant ships fade INTO the sky instead of against it —
     which is also, physically, why you lose a ship hull-down before you lose her topsails. */
  /* r395: the dome's colours were written to the screen undecoded, as linear light, so a 0x4d6f8c zenith
     came out 0x132843 and the whole sky stood as a slate over a daylit sea. It is now the sky the Shipwright
     and the close-up have, under this scene's own sun, and the fog is that sky's horizon.
     r401: the water's haze (38 km) as three.js has it, equal to it at 5 km: until then the spars faded at 2.4 km and the hulls under them did not. */
  const HORIZON = 0xe1ecf7;
  BT.scene.fog = new THREE.FogExp2(HORIZON, 0.0000725);
  BT.scene.background = new THREE.Color(HORIZON);
  /* r404: one vector for the sky, the water, the land and the key, set by each day's date and hour (btSunOf). It was
     (0.5, 0.72, 0.42) in four copies, and in this frame (+X west, +Z north) that is a sun 48 degrees up in the north-west. */
  const SUN = BT.sunDir;
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(40000, 32, 20),
    new THREE.ShaderMaterial({
      vertexShader: SHADERS['SKY_VERT.vert'], fragmentShader: SHADERS['SKY_FRAG.frag'],
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
      uniforms: { uSun: { value: SUN }, uTime: { value: 0 } } }));
  sky.frustumCulled = false; sky.renderOrder = -1000;
  BT.sky = sky;
  BT.scene.add(sky);
  BT.cam = new THREE.PerspectiveCamera(38, 1, 0.5, 90000);

  BT.hemi = new THREE.HemisphereLight(0x9dc2d8, 0x1e2a30, 1.15); BT.scene.add(BT.hemi);
  const sun = new THREE.DirectionalLight(0xfff0d6, 1.5); sun.position.copy(SUN).multiplyScalar(800);   // one sun for the sky, the sea, the fittings and the ships
  BT.scene.add(sun); BT.sun = sun;
  /* r398: the sun's shadows, over as much of the fleet as the eye is near: the map's radius is the eye's range from the fleet, so
     one texel of it is about one pixel there (fitSun, in btFrame). They fall on the ships and on the water. */
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); BT.scene.add(sun.target);

  /* the sea: the same wind-driven surface as the Yard, at fleet scale */
  /* ── ⚠ A 120 km PLANE OF TWO TRIANGLES CANNOT HAVE WAVES IN IT ────────────────────
     The old sea was PlaneGeometry(1,1,1,1) scaled to 120,000 m: four vertices. Every ripple
     on it was painted by the fragment shader, so nothing was ever displaced, nothing floated,
     and nothing could occlude anything. Real geometry is the only way a hull can sit IN the
     water rather than on a picture of it.
     Uniform tessellation over 120 km is impossible — a 118 m swell would want a million
     vertices. But the haze closes the view at uScale*14, about 3.4 km, so a plane that size
     is all anyone ever sees. Tessellate 4 km at 256 and MOVE IT WITH THE CAMERA; because the
     wave field is a function of world position, sliding the mesh under it changes nothing
     about where the crests are.
     r395: under a clear sky the haze did not close the view, and the square's corner stood on the horizon. The
     sea is now the disc the Shipwright and the close-up have, 40 m to 26 km, as many vertices as the square. */
  BT.mesh = window.SHIPS_PSG.discMesh(20, 70000, 300, 288);   // r397: 2.8 per cent, so a 60 m wave stands whole in the mesh to 430 m and a 120 m swell to 860. 70 km: the horizon of an eye 380 m up; at 26 km the water stopped short of it and the sky showed between
  BT.sea = new THREE.Mesh(window.SHIPS_PSG.radialDisc(20, 70000, 300, 288, 6371000), new window.SHIPS_HULL.ShipMaterial({
    vertexShader: SEA_VERT, fragmentShader: SEA_FRAG, defines: { WAKES: BT_WAKES, WAKE_HUB: 1, BT_TIDE: 1, WLIT: BT_WLIT },
    uniforms: { uSun: { value: BT.sunDir }, uTide: { value: 0 },   // r413: the day's tide on the intertidal ground (BTSHORE)
                uCam: { value: new THREE.Vector3() }, uTime: { value: 0 },
                uWind: { value: 9 }, uScale: { value: 240 }, uRip: { value: 3000 },
                uWave: { value: SHIPS_SEA.seaWaveUniform() }, uMesh: { value: BT.mesh }, uBack: { value: 0 }, uDrift: { value: BT.over },
                uWakePose: { value: Array.from({ length: BT_WAKES }, () => new THREE.Vector4()) }, uWakeBody: { value: Array.from({ length: BT_WAKES }, () => new THREE.Vector4()) }, uWakeN: { value: 0 }, uWakeHub: { value: new THREE.Vector3() }, uWakeGrid: { value: new THREE.DataTexture(new Uint8Array(64 * 64 * 4), 64, 64) }, uWakeTab: { value: new THREE.DataTexture(new Float32Array(BT_WAKES * 2 * 4), BT_WAKES, 2, THREE.RGBAFormat, THREE.FloatType) },   // the two seas share one program: a uniform one of them leaves out is the other's
                uDepth: { value: null }, uAnchor: { value: new THREE.Vector2() }, uSeaLevel: { value: 0 }, uFire: { value: Array.from({ length: BT_FIRE }, () => new THREE.Vector4(0, 0, 0, 0)) },   // ⚠ a Vector4's w defaults to 1: a fire at the origin   // r396: the sea ends where the shore's raster is land
                uHasDepth: { value: 0 }, uShoreB: { value: new THREE.Vector4() },
                uShoreW: { value: null }, uBW: { value: new THREE.Vector4() },   // r407: BTSHORE's wide patch; uBW all 0 is none
                uCoast: { value: null }, uHasCoast: { value: 0 }, uHasBeach: { value: 0 },   // r456: BTSHORE's coast field
                uFlatF: { value: null }, uHasFlatF: { value: 0 },   // r480: BTSHORE's flat edge, so the sea's land test (seaLandAt) is the land's
                uShoreTx: { value: new THREE.Vector2() }, uBedC: { value: new THREE.Vector3() }, uMudC: { value: new THREE.Vector3() },   // r462: SEA_FRAG btBedDepth, btBedShow; r466 uMudC
                /* r422: the stream's field (btStreamField): R is the rate over the day's, over 4; uStreamB the corner, the span and the
                   day's rate in m/s, its z 0 where there is no field; uStreamTo the day's set */
                uStream: { value: (() => { const t = new THREE.DataTexture(new Uint8Array(STRM_N * STRM_N * 4), STRM_N, STRM_N);   // R the rate, GB the direction
                  t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })() },
                uStreamB: { value: new THREE.Vector4() }, uStreamTo: { value: new THREE.Vector2(0, 1) },
                /* r460: the day's wind and fetch, and each wave's share of itself on shorter fetches (WAVE_MESH fetchShare) */
                uFetchTo: { value: new THREE.Vector4() }, uFetchN: { value: null }, uFetchW: { value: null }, uFetchNB: { value: new THREE.Vector4() }, uFetchWB: { value: new THREE.Vector4() },   // r461: the walk, baked (btFetchBake)
                uFetchAmp: { value: Array.from({ length: 8 }, () => new THREE.Vector4(1, 1, 1, 1)) }, uFetchTp: { value: new THREE.Vector4(1, 1, 1, 1) } },
  }));
  BT.sea.rotation.x = -Math.PI / 2; BT.sea.frustumCulled = false; BT.sea.receiveShadow = true;
  /* after the open-hull depth plug (renderOrder 1), so the sea cannot render inside an
     undecked hull whose floor is below the waterline — see buildShip, round 122 */
  BT.sea.renderOrder = 2;
  BT.scene.add(BT.sea);
  /* r396: the whole of the water once more, behind the land and writing no depth. Where the sea stops at the shore's raster and
     the land stands a metre above or below it, a sight line passes between the two, and what it finds is water. */
  BT.seaBack = new THREE.Mesh(BT.sea.geometry, new window.SHIPS_HULL.ShipMaterial({ vertexShader: SEA_VERT, fragmentShader: SEA_FRAG, defines: { WAKES: BT_WAKES, WAKE_HUB: 1, BT_TIDE: 1, WLIT: BT_WLIT },
    depthWrite: false, uniforms: { ...BT.sea.material.uniforms, uHasDepth: { value: 0 }, uBack: { value: 1 } } }));
  BT.seaBack.rotation.x = -Math.PI / 2; BT.seaBack.frustumCulled = false; BT.seaBack.renderOrder = 3; BT.seaBack.visible = false; BT.seaBack.receiveShadow = true;
  BT.scene.add(BT.seaBack);

  /* powder smoke: quads that bloom and drift down the wind */
  const NS = 460;
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NS * 3), 3));
  sg.setAttribute('size', new THREE.BufferAttribute(new Float32Array(NS), 1));
  sg.setAttribute('alpha', new THREE.BufferAttribute(new Float32Array(NS), 1));
  BT.smoke = new THREE.Points(sg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `attribute float size; attribute float alpha; varying float vA;
      void main(){ vA=alpha; vec4 mv=modelViewMatrix*vec4(position,1.0);
        gl_PointSize = size * 300.0 / -mv.z; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `varying float vA;
      void main(){ vec2 d=gl_PointCoord-0.5; float r=length(d);
        if(r>0.5) discard;
        float a = vA * smoothstep(0.5,0.06,r);
        gl_FragColor = vec4(vec3(0.86,0.84,0.80), a*0.88); }`,
  }));
  BT.scene.add(BT.smoke);
  BT.sp = Array.from({ length: NS }, () => ({ life: -1 }));

  let drag = null;
  cv.addEventListener('pointerdown', e => {
    drag = { x: e.clientX, y: e.clientY, lon: BT.lon, lat: BT.lat };
    cv.setPointerCapture(e.pointerId);
  });
  cv.addEventListener('pointermove', e => {
    if (!drag) return;
    BT.lon = drag.lon - (e.clientX - drag.x) * 0.006;
    BT.lat = Math.max(0.012, Math.min(0.85, drag.lat + (e.clientY - drag.y) * 0.004));
  });
  cv.addEventListener('pointerup', () => { drag = null; });
  cv.addEventListener('wheel', e => {
    e.preventDefault();
    BT.dist = Math.max(90, Math.min(btDistMax(), BT.dist * (1 + Math.sign(e.deltaY) * 0.11)));
  }, { passive: false });

  document.getElementById('btPlay').onclick = () => btSetPlaying(!BT.playing);
  document.getElementById('btDay').addEventListener('input', e => {
    /* an explicit day choice pauses the slideshow — without this the autoplay overrode
       the user's day within 9 s and wrapped on through 0 (measured live, r85) */
    btSetPlaying(false);
    BT.day = +e.target.value; btSetDay();
  });
}

/* +1 when the English lie upwind of the Armada, -1 when they do not. Read off the SAME
   lon/lat pair the globe uses, so the two views can never disagree about the weather gauge. */
/* ── r431: THE DAY'S HEADING, ONE FUNCTION FOR THE APP AND THE AUDIT ───────────────────────────────────────────────────────
   1. A facing the record attests: `hd`, with its `hdProvenance`.
   2. r431: A FLEET IN ACTION FACES THE FLEET IT IS FIGHTING. On an engaged day (`a`) of a battle in which one fleet is drawn
      turned to face the other (`face`, the galley battles), the heading is the bearing to the other fleet, which btSetDay places
      at the day's range along the wind (`sep`). Until r431 such a day took the bearing to the next day's position, which is where
      the story goes next, not where the enemy is. At Salamis it drew the Greek line at mid-morning 36 degrees off the Persian line
      130 m away, and in the afternoon 84 degrees off it, nearly end-on to a fleet 350 m away. The Persian rows, turned on the same
      heading, faced past the Greek line as well. A sailing battle (no `face`) keeps its course: the Armada sailed up the Channel
      with the English astern of it.
   3. Otherwise the bearing from this day's position to the next, and on the last day from the day before. */
function btDayHd(spec, i) {
  const C = spec.campaign || [], d = C[i];
  if (!d) return 90;
  if (isFinite(d.hd)) return d.hd;
  if (d.a && (spec.fleets || []).some(F => F.face)) return btEnemyBrg(d);
  if (C.length < 2) return 90;
  const j = Math.min(i, C.length - 2), p = C[j], n = C[j + 1];
  const mLat = 111132, mLon = 111320 * Math.cos(p.lat * Math.PI / 180);
  return Math.atan2((n.lon - p.lon) * mLon, (n.lat - p.lat) * mLat) * 180 / Math.PI;
}

/* ── r432: WHERE THE OTHER FLEET STANDS, ONE FUNCTION FOR THE ACTION, THE CHIP, THE BOARD AND THE AUDIT ──────────────────────────
   The compass bearing from the first fleet to the second. A bearing the record gives (`eb`, with its `ebProvenance`); otherwise
   the wind's: the fleet that holds the weather gauge stands upwind, and which fleet that is comes from the day's two lon/lat points.
   Until r432 the wind was the only rule. On Lepanto's late afternoon the enemy point lay south-west of the League's, upwind of the
   westerly, so the Ottoman crescent stood 600 m west of the League, astern of a line facing 120 degrees, and the chip gave the
   Ottomans the weather gauge on the afternoon the record has the westerly at the League's backs. */
function btEnemyBrg(d) {
  if (isFinite(d.eb)) return ((d.eb % 360) + 360) % 360;
  return ((d.w + (lonLatUpwind(d) > 0 ? 0 : 180)) % 360 + 360) % 360;
}

/* +1 when the second fleet stands upwind of the first. On a day with a recorded bearing (`eb`) it is read off that bearing, so the
   gauge chip and the placement cannot disagree. */
function lonLatUpwind(d) {
  if (isFinite(d.eb)) return Math.cos((d.eb - d.w) * Math.PI / 180) > 0 ? 1 : -1;
  const toWind = d.w * Math.PI / 180;
  const dx = (d.elon - d.lon) * Math.cos(d.lat * Math.PI / 180), dz = d.elat - d.lat;
  return (dx * Math.sin(toWind) + dz * Math.cos(toWind)) > 0 ? 1 : -1;
}

/* ── a station in the fleet's own frame, from the record's formation block ──────────
   Until round 80 the composition and the shape were HARDCODED here — carrack times 22 in
   a crescent, fluyt times 18 in ranks — so the Action could only ever stage 1588. The
   fleets are battle DATA now (`battle.fleets`), and this is the one implementation of a
   formation, drawn by the Action at true scale and by the globe's campaign board at token
   scale. Two shapes cover every fleet staged so far: `crescent` — horns swept back, the
   strong ships in the centre, the Armada's own — and `ranks` — a front so many metres
   across, so many rows deep. Params are metres. t runs -1..+1 across the front.
   r444: `jx` moves ships -jx, 0, +jx across the front, by their index. Ship i stands in row i % rows, so the two cycles line
   up only when the rows are a multiple of three (then jx staggers whole rows: Salamis's Persians). Otherwise two ships of one
   row can stand 2·jx nearer each other than the row's spacing, and the English fleet's four rows put four pairs 18.8 m apart
   on a 98.8 m spacing, ships of 28-42 m. The offset is now held to a quarter of the row's spacing, so no two ships of a row
   stand nearer than half of it. n is the number of ships drawn. BT.jxOld keeps the old offset. */
function formStation(form, t, i, n) {
  if (form.shape === 'crescent')
    return { x: t * form.front / 2,
             z: -Math.pow(Math.abs(t), 1.7) * form.depth + form.lead };
  let j = form.jx || 0;
  if (j && n > 1 && form.rows % 3 && !BT.jxOld) j = Math.min(j, form.rows * form.front / (n - 1) / 4);
  return { x: t * form.front / 2 + ((i % 3) - 1) * j,
           z: -(form.back || 0) - (i % form.rows) * form.gap };
}

/* ── r448: A DAY CAN DRAW ITS OWN FORMATION ────────────────────────────────────────────────────────────────────────────────
   A fleet's `form` held for every day of a battle. Where a source gives a formation's size on one day, that day carries it:
   `forms`, one entry a fleet in the order of `fleets`, null where the fleet keeps its own. On 30 July 1588 Camden gives the
   Armada's crescent "about the length of seven Miles" from wing to wing, and the day draws it 11.3 km across. The Action draws
   the day's form at true scale; the globe's campaign board draws each fleet's own form at token scale (100 times), at which an
   11 km crescent would be 1,100 km across and wider than the Channel, so the board keeps the fleet's form. BT.formOld keeps
   the fleet's form on every day. */
function btFormOf(fl, d) {
  const f = !BT.formOld && d && d.forms && d.forms[fl];
  return f || BT.spec.fleets[fl].form;
}

/* r448: how far out the camera may stand: 6 km, or twice the distance from the orbit's centre to the farthest ship placed. Camden's
   crescent on 30 July reaches 7.4 km from its middle, and at 6 km the view could not take in both of its horns. Every other day of
   every battle stands within 3 km of its centre and keeps the 6 km limit. */
function btDistMax() {
  const [cx, cz] = btTarget();
  return Math.max(6000, 2 * BT.ships.reduce((m, s) => Math.max(m, Math.hypot(s.tx - cx, s.tz - cz)), 0));
}

/* r399: a fleet's model: a vessel, or one of the battle's own (`hulls`: a vessel with the dimensions a source gives changed) */
function fleetShip(battle, id) {
  const V = APP.vessels.vessels, own = (battle.hulls || {})[id], ves = V.find(x => x.id === (own ? own.like : id));
  return own ? { ...ves, hull: { ...ves.hull, ...own.hull } } : ves;
}

/* ── THE DAY'S SUN, AT ITS HOUR (round 404) ─────────────────────────────────────────────────────────────────────────────
   Every day of every battle had one sun, 48 degrees up in the north-west, at a midnight fireship attack as at Lepanto's noon. Each campaign
   day now carries its date in the Gregorian calendar (`sun.md`, the calendar the sun keeps) and its hour: a number of hours of local sun
   time, or an event (`at`: rise, set, light, dark) and hours after it. `kind` says where it came from: recorded (a clock time in a
   source), read (the record's words on one scale, sunProvenance), inferred, or fallback (no hour in the record: 10:00, and the card says so).
   A recorded hour names its own source in `src` (r405); the chip's tooltip gives it first. Where the sources disagree on the hour,
   `contested` says how, and the chip says "(contested)".
   The sun's declination is from the day of the year and the obliquity of that century; its height and bearing from the latitude and the
   hour angle. The frame is +X west, +Z north. */
const BT_FALLBACK_H = 10;
const SUN_AT = { rise: [-0.833, 0], set: [-0.833, 1], light: [-6, 0], dark: [-6, 1] };
function sunDecl(md, year) {
  const N = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334][md[0] - 1] + md[1] - 1, r = Math.PI / 180;
  const eps = (23.4393 - 0.0130042 * (year - 2000) / 100) * r;   // the obliquity's secular term
  return -Math.asin(Math.sin(eps) * Math.cos(0.98565 * r * (N + 10) + 1.914 * r * Math.sin(0.98565 * r * (N - 2))));
}
function sunEvent(phi, dec, h0, pm) {
  const c = (Math.sin(h0) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec));
  if (Math.abs(c) > 1) return BT_FALLBACK_H;
  const H = Math.acos(c) * 12 / Math.PI; return pm ? 12 + H : 12 - H;
}
function btSunOf(b, d) {
  const s = d.sun || {}, r = Math.PI / 180, phi = (isFinite(d.lat) ? d.lat : b.lat) * r, dec = sunDecl(s.md || [6, 21], b.year);
  let hr = isFinite(s.h) ? s.h : BT_FALLBACK_H;
  if (s.at && SUN_AT[s.at]) hr = sunEvent(phi, dec, SUN_AT[s.at][0] * r, SUN_AT[s.at][1]) + (s.h || 0);
  const H = (hr - 12) * Math.PI / 12;
  const east = -Math.cos(dec) * Math.sin(H), north = Math.cos(phi) * Math.sin(dec) - Math.sin(phi) * Math.cos(dec) * Math.cos(H);
  const up = Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H);
  return { hr, dec, dir: new THREE.Vector3(-east, up, north), kind: s.md ? (s.kind || 'fallback') : 'fallback', w: s.w || '', src: s.srcProvenance || '', contested: s.contested || '' };
}
/* the lamps by the sun's height: the close-up's law (passage.js sunRig), at this scene's strengths */
function btSunRig(L) {
  const P = window.SHIPS_PSG, n = P.moonlit(L.y);
  BT.sunDir.copy(L);
  BT.keyDir.set(L.x, Math.max(L.y, 0.06 + 0.04 * n), L.z).normalize();
  if (!BT.sun) return;
  BT.sun.position.copy(BT.keyDir).multiplyScalar(800);
  BT.sunK = P.keyK(L.y); BT.sun.intensity = 1.5 * BT.sunK;
  BT.skyK = 1 + (0.55 / 1.55 - 1) * n; BT.hemi.intensity = 1.15 * BT.skyK;
  BT.tint.fromArray(P.sunTint(L.y).map((x) => x + (1 - x) * n));
  BT.sun.color.set(0xfff0d6).multiply(new THREE.Color().setRGB(BT.tint.x, BT.tint.y, BT.tint.z));
}

/* negative years are years BC — the same convention the vessel records use */
function btYear(y) { return y < 0 ? (-y) + ' BC' : '' + y; }

/* ── open ──────────────────────────────────────────────────────────────────────────── */
function btOpen(battle) {
  btInit();
  if (!battle || !battle.campaign || !battle.fleets) return false;
  BT.spec = battle;
  BT.tgt = null;                                       // r421: a camera target is the hash's, for one battle
  BT.ships.forEach(s => BT.scene.remove(s.obj));
  BT.ships = [];

  const V = (APP.vessels && APP.vessels.vessels) || [];
  battle.fleets.forEach((F, fi) => {
    /* which SIDE a fleet fights on is the record's own field where it says so — Lepanto's
       galleasses are a third fleet block (their own hull, their own formation, a station
       ahead of the line) but they are League ships, anchored at fleet 0's origin. Without
       `side` the block's index is its side, which is every two-fleet battle unchanged. */
    const side = F.side !== undefined ? F.side : fi;
    /* r399: the fleet is the ships it had (`ships`: model and number, shipsProvenance; a fleet of one model is that model n times),
       dealt through the formation so that no model stands in one block. Each is the whole ship: until this round they were the
       globe's tokens, and no galley in this view had an oar. `furled` is the canvas state (Research/SALAMIS.md). */
    const kinds = (F.ships || [[F.id, F.n]]).map(([id, n]) => {
      const ves = fleetShip(battle, id);
      const proto = window.SHIPS_HULL.buildShip(ves.hull, { furled: !!F.furled, fleet: true });
      window.SHIPS_HULL.castShadows(proto);              // r398: a clone keeps the flags
      return { id, n, ves, proto, P: compilePolar(ves.polar), k: 0 };      // one compiled polar a model: route.js's own
    });
    /* ⚠ Object3D.clone() DEEP-COPIES userData THROUGH JSON: never read a live reference (a material, a Vector3) out of a clone's
       userData. Meshes share their material by reference, so the proto's is the one every clone draws with. */
    for (let i = 0; i < F.n; i++) {
      const K = kinds.reduce((a, b) => ((b.k + 0.5) / b.n < (a.k + 0.5) / a.n ? b : a)); K.k++;
      const { ves, proto, P } = K, o = K.k === 1 ? proto : proto.clone();
      const holder = new THREE.Group();
      /* the hull's bow is at local -X; a quarter turn puts it on local +Z, which is this
         view's forward, so heading is a plain rotation about Y from here on */
      o.rotation.y = Math.PI / 2;
      o.position.y = -(proto.userData.waterlineY || 0);   // r397: she floats on her marks, as she does at sea; the Action set the hull's own zero on the water
      holder.add(o);
      BT.scene.add(holder);
      const t = (i - (F.n - 1) / 2) / ((F.n - 1) / 2);
      const st = formStation(F.form, t, i, F.n);
      BT.ships.push({
        obj: holder, K, set: o, furl: null, fleetFurled: !!F.furled, id: K.id, side, P, loa: ves.hull.loa, beam: ves.hull.beam, room: Math.max(ves.hull.beam, proto.userData.oarSpan), draught: ves.hull.draught,
        /* r437: the oar bank's reach along her length, metres forward of her centre (hull x runs aft) */
        ends: proto.userData.bodyX ? [-proto.userData.bodyX[1], -proto.userData.bodyX[0]] : null,   // r437: her drawn stern and stem, m forward of her centre
        /* r438: her bottom as built, [metres forward of her centre, depth under the load waterline], one a metre */
        sole: proto.userData.sole ? proto.userData.sole.map(([x, d]) => [-x, d]) : null,
        soleMid: proto.userData.sole ? proto.userData.sole.reduce((a, b) => Math.abs(b[0]) < Math.abs(a[0]) ? b : a)[1] : 2,   // her depth at her centre
        oarU: proto.userData.oarX && proto.userData.oarSpan > ves.hull.beam + 0.5 ? [-proto.userData.oarX[1], -proto.userData.oarX[0]] : null,
        t, x: 0, z: 0, hd: 0, spd: 0, phase: i * 1.7,
        /* `face` turns the fleet on its snap heading: 1588's fleets ran the same course
           in line ahead, but at Salamis the column met the line BOW TO BOW, and a line
           snapped stern-to its enemy is the aback fault at fleet scale */
        face: (F.face || 0) * Math.PI / 180,
        face0: (F.face || 0) * Math.PI / 180,        // r433: the fleet's own turn; a day's `ehd` (btFaceOf) overrides it for that day
        /* bare spars barely heel: most of the heeling moment IS the canvas */
        heelK: F.furled ? 0.2 : 1,
        sx: st.x, sz: st.z, fl: fi, fi: i, fn: F.n, form: F.form,   // r448: her index in the fleet, and the form her station was drawn from
        /* r424: her row in a `ranks` fleet, which the day can string out along a fairway (btFile) */
        ranks: F.form.shape === 'ranks', row: F.form.shape === 'ranks' ? i % F.form.rows : 0, rows: F.form.rows || 1, back: F.form.back || 0,
      });
    }
  });

  btShoreLoad(battle, btShoreOf(battle, battle.campaign[0]));   // r450: the first day's patch
  BT.day = 0; BT.t = 0; btSetPlaying(true);
  const sl = document.getElementById('btDay');
  sl.max = battle.campaign.length - 1; sl.value = 0;
  document.getElementById('battle').classList.remove('hidden');
  document.getElementById('btTitle').textContent = battle.name;
  btSetDay();
  btPlace(true);
  BT.on = true;
  btResize();
  return true;
}

/* ── a day: the wind, and where the two fleets stand relative to each other ────────── */
function btSetDay() {
  const C = BT.spec.campaign, d = C[BT.day];
  /* r450: the day's own shore (btShoreOf). Decoded with the battle, so the switch is immediate; before the decode is in, the load
     itself applies the patch the latest day asked for */
  { const sh = btShoreOf(BT.spec, d);
    if (BT.shoreFor === BT.spec.id && BT.shoreSpec !== sh && !btShoreUse(BT.spec, sh)) btShoreLoad(BT.spec, sh); }
  BT.wind = d.w; BT.force = d.f;
  /* r413: THE TIDE'S HEIGHT AT THE DAY'S HOUR. A day on a shore whose intertidal ground is drawn carries `tide` (metres about
     mean sea level, from the port's establishment and its spring and neap levels at the day's hour: Research/tide-establishment.py,
     tideProvenance). The water stands that much higher on the flats; every other day's sea stands at mean sea level. Set before
     the placement, which reads the ground through btShoreElev. */
  BT.tide = d.tide && isFinite(d.tide.h) ? d.tide.h : 0;
  BT.sea.material.uniforms.uTide.value = BT.tide;
  if (BT.land) BT.land.material.uniforms.uTide.value = BT.tide;
  /* Beaufort to m/s once per day — v = 0.836·B^1.5, the scale's defining relation — so the
     frame loop hands polarSpeed a true wind speed, not a force number. */
  BT.tws = 0.836 * Math.pow(d.f, 1.5);
  /* r448: each ship's station from the day's form (btFormOf). A ship whose form changes with the day is put on her new station:
     the Armada's horns stand 5.6 km out on 30 July and 260 m out on 31 July, and sailing that at her pace would take her most of an
     hour of the view's clock. */
  let reform = false;
  BT.ships.forEach(s => {
    const f = btFormOf(s.fl, d);
    if (f === s.form) return;
    const st = formStation(f, s.t, s.fi, s.fn);
    s.sx = st.x; s.sz = st.z; s.form = f; reform = true;
    s.ranks = f.shape === 'ranks'; s.row = s.ranks ? s.fi % f.rows : 0; s.rows = f.rows || 1; s.back = f.back || 0;
  });
  /* ── THE STREAM IS A FACT OF THE DAY (round 158, Myeongnyang) ──────────────────────
     A campaign day may carry the tidal stream as data — `cs` the set (degrees toward),
     `ck` the rate in knots — and btFrame advects every hull that is not lying to an
     anchor with it. `anc` lists the fleet sides the record says were anchored that day:
     the diary's "dropped anchor" is what let thirteen hulls with a 2.5-kn oar floor
     hold their water through a flood no oar could pull against. */
  BT.curMs = isFinite(d.ck) ? d.ck * KN : 0;
  BT.curTo = (isFinite(d.cs) ? d.cs : 0) * Math.PI / 180;
  BT.anc = Array.isArray(d.anc) ? d.anc : [];
  BT.moor = Array.isArray(d.moor) ? d.moor : [];   // r440: the sides the record has riding to two anchors
  btCanvas();
  BT.curDay = d; btFire(d);
  BT.over.set(0, 0);
  BT.sea.material.uniforms.uWind.value = BT.tws;      // r396: the wind the ships sail in; it was 2.5 + 1.9 F, half a force more in a fresh breeze
  /* r397: the day's own sea: its wind over the fetch and the depth the record gives it (battles.json, seaProvenance) */
  BT.waves = SHIPS_SEA.windSea(BT.tws, d.fetch * 1000, d.depth, (d.w + 180) * Math.PI / 180);
  SHIPS_SEA.updateWaveUniform(BT.sea.material.uniforms.uWave.value, BT.waves);
  /* r460: sheltered water carries the sea its own fetch raises: SEA_VERT walks upwind from each point (BTSHORE btFetchM) */
  { const U = BT.sea.material.uniforms, h = (d.w + 180) * Math.PI / 180, F = d.fetch * 1000;
    if (isFinite(F) && F > 0) {
      U.uFetchTo.value.set(-Math.sin(h), Math.cos(h), F, 0); BT.fetchRefGrid = null;   // w: read once the patch is in (btFrame)
      const FA = SHIPS_SEA.fetchAmp(BT.tws, F, d.depth);
      FA.forEach((a, i) => U.uFetchAmp.value[i].set(a[0], a[1], a[2], a[3]));
      U.uFetchTp.value.set(FA.tp[0], FA.tp[1], FA.tp[2], FA.tp[3]);
      BT.fetchAmp = FA; BT.fetchSeq = (BT.fetchSeq || 0) + 1;
    } else { U.uFetchTo.value.set(0, 1, 0, 0); BT.fetchAmp = null; BT.fetchSeq = (BT.fetchSeq || 0) + 1; }
  }
  const CARD = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
  document.getElementById('btDate').textContent = d.d + ' ' + btYear(BT.spec.year);
  /* r420: the day's stream record. Off Calais it rides on the height (tide.s, r415); at Myeongnyang the record is a dated hindcast
     of the stream alone (`stream`, Research/myeongnyang-stream.py), on a patch with no drawn flats to carry a height. */
  const ST = btStreamOf(d);
  /* r425: the set the header names is BT.curTo, which on a day with a field is the field's direction at the anchor (btStreamField),
     so the header is written in chip(), which runs again once the field is solved */
  const windChip = () => { document.getElementById('btWind').innerHTML =
    '<b>' + CARD[Math.round(d.w / 22.5) % 16] + '</b> force ' + d.f
    + (isFinite(d.ck) ? (ST ? ' · ' + ST[0] + ' ' : ' · tide ') + btKnHere(d) + ' kn ' + CARD[Math.round(BT.curTo * 180 / Math.PI / 22.5 + 16) % 16] + (ST ? ', derived' : '') : ''); };
  document.getElementById('btText').textContent = d.t;
  /* r404: the day's sun, from its date and hour (battles.json `sun`, sunProvenance); the card says where the hour came from */
  const SN = btSunOf(BT.spec, d); btSunRig(SN.dir);
  const el = Math.asin(SN.dir.y) * 180 / Math.PI, az = (Math.atan2(-SN.dir.x, SN.dir.z) * 180 / Math.PI + 360) % 360;
  const mins = Math.round((((SN.hr % 24) + 24) % 24) * 12) * 5 % 1440, clock = String(mins / 60 | 0).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
  const at = el > 0.5 ? 'sun ' + Math.round(el) + '° up in the ' + CARD[Math.round(az / 22.5) % 16] : el > -0.5 ? 'sun on the horizon' : 'sun ' + Math.round(-el) + '° under the horizon';
  const se = document.getElementById('btSun');
  /* r407: the hour's source (srcProvenance), `contested` and sunProvenance are published in data/provenance.json and merged by
     APP.loadProvenance, which until r407 nothing called: the live chip had no "(contested)" and its tooltip no account. The chip is
     drawn now and drawn again once they are merged, if this day is still the one shown. */
  const chip = () => { const SN = btSunOf(BT.spec, d); se.textContent = (SN.kind === 'fallback' ? 'hour not recorded, drawn at ' + clock : clock + ' sun time, ' + (SN.kind === 'inferred' ? 'inferred: ' : '') + SN.w + (SN.contested ? ' (contested)' : '')) + ' · ' + at
    /* r413: the tide's height at this hour rides the hour's chip; in the header it wrapped the date onto two lines (r413 wit/grav-tide-ba.png) */
    + (d.tide ? ' · water ' + Math.abs(d.tide.h).toFixed(1) + ' m ' + (d.tide.h >= 0 ? 'above' : 'below') + ' mean level, ' + (d.tide.rise > 0 ? 'rising' : 'falling') + ', derived' : '');
  se.title = (SN.contested ? 'Contested: ' + SN.contested + '\n\n' : '') + (SN.src ? 'This hour: ' + SN.src + '.\n\n' : '') + (BT.spec.sunProvenance || '')   // r405: the day's own source first
    /* r413: and the tide's: its high and low waters, and how it was derived (tideProvenance, in provenance.json on the published site) */
    + (d.tide ? '\n\nThe tide at ' + d.tide.port + ': ' + d.tide.ev.map(e => e[0] + ' ' + e[1] + ' sun time, ' + (e[2] >= 0 ? '+' : '') + e[2] + ' m').join('; ')
       + '. ' + (BT.spec.tideProvenance || '') : '');
    /* r415: a stream derived from the sailing directions (tide.s) says how on the wind chip; streamProvenance, like the tide's, is
       in provenance.json on the published site, so this is drawn again once it is merged */
    const PK = BT.strm && BT.strm.day === d ? btStreamPeak() : null;
    /* r425: and where the record was measured (`streamAt`), the field's set and rate there beside the record's set */
    const RA = PK ? btStreamRecordAt(d) : null, deg = a => Math.round((a % 360 + 360) % 360) + '°';
    windChip();
    document.getElementById('btWind').title = ST ? 'The ' + ST[0] + ' began at ' + ST[1] + ' sun time and turns at '
      + ST[2] + '.' + (PK ? ' It runs ' + btKnHere(d) + ' kn here, setting ' + deg(BT.curTo * 180 / Math.PI) + ', and ' + (PK.ms / KN).toFixed(1) + ' kn where it runs fastest.' : '')
      + (RA ? ' In ' + RA.w + ', it sets ' + deg(RA.to) + ' at ' + RA.kn.toFixed(1) + ' kn' + (isFinite(d.cn) ? ', the hindcast\'s rate there at this hour' : '')
         + '; the record\'s set there is ' + deg(d.cs) + '.' : '')
      + '\n\n' + (BT.spec.streamProvenance || '') : '';
  }; BT.curDay = d; chip();
  /* ⚠ APP is a script-scope const in app.js, not a window property (the FROZEN trap): window.APP is undefined */
  /* r446: the range chip says how each fleet's formation was drawn (formProvenance, in provenance.json on the published site):
     the fronts and depths are drawn to fit the frame, and the record gives the shape and the order, not the width. */
  const formTip = () => { document.getElementById('btRange').title = BT.spec.fleets.filter(F => F.formProvenance)
    .map(F => F.name + ': ' + F.formProvenance).join('\n\n'); };
  formTip();
  if (typeof APP !== 'undefined' && APP.loadProvenance) APP.loadProvenance().then(() => { if (BT.curDay === d) { chip(); formTip(); } });

  /* ── WHERE THE OTHER FLEET IS ──────────────────────────────────────────────────────
     Distance comes from the record — `rng`, the day's engagement range in metres. DIRECTION
     is computed, not authored: whichever fleet holds the weather gauge is placed upwind, using
     the same geometry the campaign bar reports. So the two views cannot disagree about who had
     the wind, and the shrinking range from 900 m in the Channel to 110 m at Gravelines is the
     tactical argument of the whole campaign, visible as distance.
     r432: UNLESS THE RECORD GIVES THE BEARING (`eb`, btEnemyBrg). Galleys fought under oars, and the wind does not say where the enemy stood: Lepanto's corsair
     squadron came back on the League's join from seaward, downwind, and the wind's rule stood it astern of the League.

     ⚠ NOT from the lon/lat offsets. Those are drawn for legibility at ocean scale and would put
     the enemy 33 km away — over the horizon, in a view whose entire purpose is true scale. */
  const toWind = (d.w) * Math.PI / 180;               // bearing the wind comes FROM
  const engSep = lonLatUpwind(d);
  /* r432: or along the bearing the record gives (btEnemyBrg). x is west-positive: the compass bearing e is (-sin e, cos e). */
  const ebR = btEnemyBrg(d) * Math.PI / 180;
  BT.sep = isFinite(d.eb) ? { x: -Math.sin(ebR) * d.rng, z: Math.cos(ebR) * d.rng }
                          : { x: -Math.sin(toWind) * d.rng * engSep, z: Math.cos(toWind) * d.rng * engSep };
  /* the day's geographic anchor: fleet 0's position, the origin of the local frame. The
     shore mesh and the grounding rule both derive lon/lat from local metres through this. */
  BT.dayLonR = d.lon * Math.PI / 180; BT.dayLatR = d.lat * Math.PI / 180;
  if (BT.land) BT.land.material.uniforms.uDay.value.set(BT.dayLonR, BT.dayLatR);
  BT.sea.material.uniforms.uAnchor.value.set(BT.dayLonR, BT.dayLatR);
  btStreamField(d); BT.chip = chip; chip();   // r422: the field, and the chip that names its fastest water
  BT.file = btFile(d);                         // r424: a fleet strung out along its fairway, after the field it is laid on
  BT.engSep = engSep;
  /* the course is the track's own bearing, this day to the next — and on the LAST day the
     previous day to this one, the heading the fleet arrived on. The old fallback was a
     hardcoded 90, east up the Channel, which pointed the Armada at Norway on the one day
     its record says it ran north about Scotland.
     ⚠ UNLESS THE DAY SAYS OTHERWISE. Lepanto's battle days walk the STORY across the
     field — noon at the galleasses, then the north flank, then the centre, then the
     south — so the track's bearing is the order of telling, not the fleet's facing, and
     it pointed the League line north-west at a crescent standing to the east. Where the
     record attests a facing (the League met the crescent head-on, heading east into the
     mouth), the day carries it as `hd` and the track bearing is only the fallback. */
  BT.fleetHd = btDayHd(BT.spec, BT.day);
  btGaugeWay(d);
  BT.faced = BT.spec.fleets.some(F => F.face);
  document.getElementById('btRange').textContent =
    d.rng >= 1000 ? (d.rng / 1000).toFixed(1) + ' km apart' : d.rng + ' m apart';
  btPlace(reform);
}

/* r426: the weather gauge (or the stream's, where the record makes the stream the contest) and the fleet's way, from the day's stream.
   btSetDay runs it, and the shore's arrival runs it again: the field is solved only once the raster is in, and solving it sets the
   day's rate and set at the anchor (btStreamField). Until r426 the gauge and the way kept the values read before the field. */
function btGaugeWay(d) {
  const engSep = BT.engSep, FL = BT.spec.fleets;
  let gaugeFleet = engSep > 0 ? FL[1] : FL[0];
  BT.gauge = gaugeFleet.name + ' holds the weather gauge';
  /* in a tide race the gauge that matters is the STREAM's: it runs with whichever fleet
     it carries toward its enemy. At Myeongnyang that exchange — flood against ebb — IS
     the battle, so on a day that states a stream the card states the water, not the wind. */
  /* r415: ONLY WHERE THE RECORD MAKES THE STREAM THE CONTEST (streamGauge). At Gravelines the record's point is the wind, and a
     derived stream there is a fact of the water, not the gauge. */
  if (BT.curMs > 0 && BT.spec.streamGauge) {
    const withF0 = (-Math.sin(BT.curTo)) * BT.sep.x + Math.cos(BT.curTo) * BT.sep.z > 0;
    gaugeFleet = withF0 ? FL[0] : FL[1];
    BT.gauge = 'the tide runs with the ' + gaugeFleet.name;
  }
  /* r398: THE FLEET IS UNDER WAY. The frame goes with it at the rate the record gives (`way`, knots made good between this day's
     position and the next, wayProvenance), along its course, or at what its slowest ship can do on that course if that is less. */
  const hd0 = BT.fleetHd * Math.PI / 180;
  let rw0 = (BT.fleetHd - d.w) % 360; if (rw0 > 180) rw0 -= 360; if (rw0 < -180) rw0 += 360;
  /* r417: the way is over the ground and the polar is through the water, so the slowest ship's polar caps it with the stream's share
     along the course added. Without it a fair flood (8 Aug, 00:30: 2.9 kn under a fleet making 4) cut the way to less than the
     stream, and every ship turned across it to keep her station. */
  BT.way = Math.max(0, Math.min((d.way || 0) * KN, Math.min(...BT.ships.map(s => polarSpeed(s.P, BT.tws, rw0) * KN)) + BT.curMs * Math.cos(BT.curTo - hd0)));
  BT.wayX = -Math.sin(hd0) * BT.way; BT.wayZ = Math.cos(hd0) * BT.way;
  document.getElementById('btGauge').textContent = BT.gauge;
  document.getElementById('btGauge').className = 'gauge ' + (gaugeFleet.chip || '');
}

/* put each ship on its station; `snap` teleports, otherwise they sail to it */
/* r398: how deep two hulls, each a rectangle on its own heading, stand in one another: metres, or nothing. Ships in company keep
   half a beam of clear water. */
function btFoul(a, ah, b, bh) {
  const dx = b.tx - a.tx, dz = b.tz - a.tz, gap = (a.beam + b.beam) / 4;      // `room` is her breadth with her oars out
 
  if (Math.hypot(dx, dz) > (a.loa + b.loa) / 2 + gap + 1) return 0;
  let m = 1e9;
  for (const h of [ah, ah + Math.PI / 2, bh, bh + Math.PI / 2]) {
    const ux = -Math.sin(h), uz = Math.cos(h);
    const r = (s, q) => Math.abs(ux * -Math.sin(q) + uz * Math.cos(q)) * s.loa / 2 + Math.abs(ux * Math.cos(q) + uz * Math.sin(q)) * s.room / 2;
    m = Math.min(m, r(a, ah) + r(b, bh) + gap - Math.abs(dx * ux + dz * uz));
  }
  return Math.max(0, m);
}

/* ── r427: A LINE LIES ACROSS THE WATER IT HAS ─────────────────────────────────────────────────────────────────────────────
   A fleet's front is a span across its own heading, laid about its anchor. Where an end of it fell on land, each ship on land was
   taken back toward the anchor on her own, to the first point afloat, and the separation then spread the pile out: at Myeongnyang
   the record's "single line across the basin north of the neck" put five of its thirteen ships within 70 m of one another at
   the west end of Yangdo, because the anchor stands 220 m from that shore and the line's half-front is 400 m, while the water
   runs on past the other end for more than 700 m.
   The front is now fitted to the stretch of its own axis that is afloat through the anchor (afloat for the fleet's longest hull,
   on the line's heading, at 10 m steps). If the stretch is as long as the front, the line keeps its spacing and slides along
   its axis by the least distance that brings both ends afloat; if it is shorter, the spacing closes evenly to fill it. A line
   whose ends are both afloat is not touched. A fleet strung along a fairway (btFile) stands across that fairway instead.
   Ships still on land after this stand off it by the least distance when there is water within a ship's length of the station
   (r434), and otherwise (a rear row behind a headland) take the old way back toward the anchor. */
/* ── r440: A FLEET AT ANCHOR STANDS FAR ENOUGH APART TO SWING ──────────────────────────────────────────────────────────────────
   Ships at anchor in one stream swing together when the tide turns, and two ships whose hawses lie closer than about a ship's
   length foul each other half way round, whether each rides to one anchor or is moored on two. The formation is drawn for a fleet
   under way: at Calais the Armada's neighbours stood 25-35 m apart, and its ships are 19-47 m long, so 15 pairs on 6 August and 16
   on 7 August would have run into each other at the turn of the tide (20:46 on the 6th, about 21:30 on the 7th), and 4 English
   pairs each night. The record has the Armada "in close order" at the fireships and records no fouling at anchor. A fleet at
   anchor now opens its stations from its origin by the least factor, in steps of 5 per cent, at which no two of its ships foul in
   the swing (btSwingFoul, each round her own anchor or hawse), before the shore and the other hulls are read. A fleet that already
   has the room is not moved, and neither is a front fitted to the shore's water (btFleetFits), whose spacing the water sets: at
   Myeongnyang the Korean line's 50 m stations swing clear. The factor is found to 5 per cent by halving, between the first step
   of half that clears and the one before it. BT.roomOld keeps the drawn spacing. */
function btSwingRoom(fit) {
  const out = BT.room = {}, h = BT.fleetHd * Math.PI / 180;
  if (BT.roomOld) return out;
  [0, 1].forEach(side => {
    const S = BT.ships.filter(s => s.side === side && btAnchored(s));
    if (!S.length || S.some(s => fit[s.fl] || (BT.file && BT.file.side === side && s.ranks))) return;
    const ox = side === 0 ? 0 : BT.sep.x, oz = side === 0 ? 0 : BT.sep.z;
    const fouls = k => { const P = S.map(s => { const hf = s.ranks ? h + s.face : h, x = ox - k * (s.sx * Math.cos(hf) + s.sz * Math.sin(hf)), z = oz + k * (s.sz * Math.cos(hf) - s.sx * Math.sin(hf)),
        d = btRides(btStreamHere(x, z)), q = { tx: x, tz: z, loa: s.loa, beam: s.beam, room: s.room, side }; return [q, d, btAnchorOf(q, x, z, d)]; });
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) if (btSwingFoul(P[i][0], P[i][1], P[i][2], P[j][0], P[j][1], P[j][2]) > 0) return true;
      return false; };
    if (!fouls(1)) return;
    let hi = 1; while (hi < 4 && fouls(hi += .5));
    let lo = hi - .5; while (hi - lo > .05) { const m = (lo + hi) / 2; if (fouls(m)) lo = m; else hi = m; }
    out[side] = hi;
  });
  return out;                              // BT.room, read by the audit (A-SWING)
}

function btFleetFits() {
  const out = {};
  if (!BT.shoreGrid) return out;
  const h = BT.fleetHd * Math.PI / 180, FI = BT.file, by = {};
  BT.ships.forEach(s => (by[s.fl] = by[s.fl] || []).push(s));
  for (const fl in by) {
    const S = by[fl], s0 = S[0];
    if (FI && FI.side === s0.side && s0.ranks) continue;
    const hf = s0.ranks ? h + s0.face : h, c = Math.cos(hf), sn = Math.sin(hf);
    const ox = s0.side === 0 ? 0 : BT.sep.x, oz = s0.side === 0 ? 0 : BT.sep.z;
    const big = S.reduce((a, b) => (b.loa > a.loa ? b : a));
    const wet = u => btAfloat(big, ox - u * c, oz - u * sn, hf);
    if (!wet(0)) continue;
    let lo = Infinity, hi = -Infinity;
    S.forEach(s => { const x = s.sx * (BT.room[s.side] || 1); lo = Math.min(lo, x); hi = Math.max(hi, x); });   // r440: at the room the swing needs
    const reach = hi - lo + Math.max(-lo, hi), sp = Math.max(20, (hi - lo) / Math.max(1, S.length - 1));
    /* the stretch ends at the shore: a shoal narrower than one station's spacing lies inside it; a ship whose station falls on it
       is moved off it below. r446: at Myeongnyang on five of the eight days that is one 10 m step of the Korean line, 320 m from
       the anchor, where the longest hull is not afloat over 6.8 m of water at her centre. The "20 m patch 60 m from the anchor,
       under 3.8 m water" this comment named until r446 is not in the patches r435 re-floored. */
    const next = (u, dir) => { for (let k = 10; k <= sp; k += 10) if (wet(u + dir * k)) return u + dir * k; return null; };
    let a = 0, b = 0, n;
    while (a > -reach && (n = next(a, -1)) !== null) a = n;
    while (b < reach && (n = next(b, 1)) !== null) b = n;
    if (lo >= a && hi <= b) continue;
    if (hi - lo <= b - a) { const d = lo < a ? a - lo : b - hi; out[fl] = { f: x => x + d, a, b, lo, hi, shift: d }; }
    else out[fl] = { f: x => a + (x - lo) * (b - a) / (hi - lo), a, b, lo, hi, scale: (b - a) / (hi - lo) };
  }
  BT.fits = out;                           // read by the audit (A-LINEFIT)
  return out;
}

/* ── r433: THE OTHER FLEET'S OWN HEADING ───────────────────────────────────────────────────────────────────────────────────────
   A fleet's `face` turns it on the day's heading for the whole battle: at Salamis the Persian fleet faced the Greek line (180). On
   the afternoon of the rout the record has the Persians running out of the strait for Phalerum (Herodotus 8.91), and the fleet was
   drawn turned toward its pursuers. A day can give the second side's own compass heading (`ehd`, with `ehdProvenance`); its
   ships are turned on that, and their ranks are laid astern of it. Every other day keeps the fleet's `face`. */
function btFaceOf(s, d) {
  return s.side === 1 && d && isFinite(d.ehd) ? (d.ehd - BT.fleetHd) * Math.PI / 180 : s.face0;
}

function btPlace(snap) {
  const set = [];                          // the hulls that have their water already
  { const dd = BT.spec.campaign[BT.day]; BT.ships.forEach(s => { s.face = btFaceOf(s, dd); }); }   // r433: before the fits, which lay ranks on it
  BT.room = {};
  const fit0 = btFleetFits(), fits = Object.keys(btSwingRoom(fit0)).length ? btFleetFits() : fit0;   // r440: at the room the swing needs
  BT.ships.forEach(s => {
    const h = BT.fleetHd * Math.PI / 180;
    const ox = s.side === 0 ? 0 : BT.sep.x, oz = s.side === 0 ? 0 : BT.sep.z;
    /* ── r424: A FLEET'S RANKS LIE ASTERN OF ITS OWN BOWS ─────────────────────────────────
       A fleet turned on the day's heading (`face`) was turned ship by ship, and its ranks were still laid astern of the day's
       heading, which for a fleet facing the other way is ahead of its own bows. At Myeongnyang the Japanese vanguard faced the
       Korean line from 400 m and its seven rear rows stood between the two fleets, the last of them 80 m past the Korean anchor;
       at Salamis the Persian rows stood up to 280 m into the Greek line. A `ranks` fleet's stations now turn with its facing.
       A crescent keeps the day's heading: whether a faced crescent's horns lead or trail is a question of the record. */
    const hf = s.ranks ? h + s.face : h;
    /* station rotated into the fleet's heading: forward is (-sin h, cos h), the ship's own
       starboard (+sx) is (-cos h, -sin h) — the compass-to-local map, west-positive x */
    const kr = BT.room[s.side] || 1, sx = fits[s.fl] ? fits[s.fl].f(s.sx * kr) : s.sx * kr, sz = s.sz * kr;   // r427: her place across a front fitted to its water; r440: at swing room
    s.tx = ox - (sx * Math.cos(hf) + sz * Math.sin(hf));
    s.tz = oz - sx * Math.sin(hf) + sz * Math.cos(hf);
    /* r424: on a day that strings her fleet out along a fairway, her row stands at its place along it and she at her place across it */
    let px = ox, pz = oz;
    const FI = BT.file && BT.file.side === s.side && s.ranks ? BT.file : null;
    if (FI) {
      const at = s.back + s.row * Math.max(0, FI.L - s.back) / Math.max(1, s.rows - 1), P = btFileAt(FI, at);
      s.tx = P[0] + P[3] * s.sx; s.tz = P[1] - P[2] * s.sx; px = P[0]; pz = P[1];
    }
    /* r417: A FLEET OUT OF ITS STATION. A day may say its fleet was scattered (`scat`, metres): each ship stands that far at most off
       her place in the formation, by a fixed draw per ship. After the fireships the Armada had cut its cables in the dark. */
    const sc = BT.curDay && BT.curDay.scat, k = BT.ships.indexOf(s);
    if (sc && s.side === 0) { s.tx += sc * (2 * btHash(k * 2.1) - 1); s.tz += sc * (2 * btHash(k * 7.3 + 1) - 1); }
    /* ── THE WORLD CONSTRAINS THE STATION ───────────────────────────────────────────────
       A formation is a drawing; a shore is a fact. Where the drawn station falls on dry
       land — a wing of the line overlapping a headland the record's own strait puts there —
       the ship takes the nearest afloat point back along the line to her fleet's anchor,
       which is validated water for every day. The line compresses against the coast, which
       at Salamis is not a compromise: it is the battle. */
    /* r427: A SHIP AT ANCHOR LIES TO THE WATER SHE IS IN, WHEREVER HER BERTH ENDS UP. Her heading was read once, at the drawn
       station, and the shore and the separation below then moved her as far as 50 m into other water: at Myeongnyang the five
       ships at the western point lay up to 25 degrees off the pull at their own berths (ship 0 at 230.5 where btRides gives 205.4).
       Every berth tried is now tried on the heading she would lie on there, and she keeps the heading of the berth she gets. A
       ship under way lies on the fleet's heading wherever she stands. */
    const anc = btAnchored(s), liesAt = (x, z) => anc ? btRides(btStreamHere(x, z)) : btLies(s, h + s.face);
    let lies = liesAt(s.tx, s.tz);
    const berth = (x, z, L) => !anc || BT.swingOld || BT.clearOld || BT.orderOld
      ? btAfloat(s, x, z, L) && (!anc || BT.swingOld || (BT.clearOld ? btSwing(s, x, z, L) <= 0 : btSwingClear(s, x, z, L)))   // r439: and room to swing
      /* r443: the same test, cheapest read first. Near a point most berths that pass btAfloat fail the swing on its first read, so her
         centre, then the ceiling over her whole swing, then that first read, and only then the forty points afloat. BT.orderOld */
      : btElevLocal(x, z) + (s.sole && !BT.soleOld ? s.soleMid : 2) <= 0 && ((!BT.areaOld && btSwingArea(s, x, z, L))
        || (!btSwingRefused(s, x, z, L) && btAfloat(s, x, z, L) && btSwingRest(s, x, z, L)));
    s.shore = null;                                   // r434: the move the shore made, read by the audit (A-SHORESTEP)
    s.st = [s.tx, s.tz];                              // r434: her station, before the shore and the other hulls move her
    if (BT.shoreGrid && !berth(s.tx, s.tz, lies)) {
      const fx = s.tx, fz = s.tz;
      /* ── r434: A STATION NEAR THE WATER STANDS OFF THE SHORE BY THE LEAST DISTANCE ──────────────────────────────────────────
         The walk below takes a station on land back toward her fleet's origin, 25 m a step. That is right for a wing on a
         headland, and wrong for a station at the water's edge: at Myeongnyang on 25 October a point of land reaches to 10 m
         ahead of the Korean line at the south-west end ship's station. She was afloat 8 m astern of it, and the walk put her
         24.5 m along the line toward her neighbour, 26 m from him on a 50.7 m station. A station with water within one ship's
         length now takes the nearest berth where all of her is afloat, tried in rings 2 m apart, 2 m apart around each ring, from right astern of her own bows
         outward on either side, each on the heading she would lie on there. A station deeper on land walks back as before. */
      const hb = h + (s.face || 0);
      const near = anc && !BT.swingOld ? btAnchorOf(s, fx, fz, lies)[2] + s.loa / 2 : s.loa;   // r439: at anchor, her swing
      for (let r = 2; r <= near && s.tx === fx && s.tz === fz; r += 2) {
        const n = Math.max(8, Math.ceil(Math.PI * r));        // candidates 2 m apart around the ring
        for (let k = 0; k < n; k++) { const a = hb + Math.PI * (1 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 2 / n);
          const qx = fx - Math.sin(a) * r, qz = fz + Math.cos(a) * r, L = liesAt(qx, qz);
          if (berth(qx, qz, L)) { s.tx = qx; s.tz = qz; lies = L; break; } }
      }
      /* ── r436: A STATION DEEP ON LAND TAKES THE NEAREST WATER ON HER FLEET'S SIDE OF THE SHORE ──────────────────────────────
         A station with no water within a ship's length walked back toward her fleet's origin (or her row's place on a fairway)
         25 m a step, and stood at the first step afloat. The walk is a direction, not a distance: at Myeongnyang on 25 October the
         three rear rows of the Japanese fleet stood on the point at Eoranpo and walked 73-170 m where water lay 42-54 m from their
         stations; at Gravelines on 8 August five ships on the banks walked 123-219 m where water deep enough lay 54-138 m off.
         She now takes the nearest berth afloat, in rings 2 m apart, 2 m apart around each ring, out to the walk's own distance,
         among the berths from which the water runs unbroken to her fleet's origin (sampled every 5 m), so the nearest water is
         never the far side of a headland. A station where no ring finds such a berth walks back as before. */
      if (s.tx === fx && s.tz === fz) {
        const vx = px - fx, vz = pz - fz, len = Math.hypot(vx, vz);
        const open = (qx, qz) => { const d = Math.hypot(px - qx, pz - qz), m = Math.ceil(d / 5);
          for (let j = 1; j < m; j++) if (btElevLocal(qx + (px - qx) * j / m, qz + (pz - qz) * j / m) > 0) return false; return true; };
        let wlen = len;                                   // the walk's distance, which bounds the rings
        { const n = Math.max(1, Math.ceil(len / 25));
          for (let k = 1; k <= n; k++) { const qx = fx + vx * k / n, qz = fz + vz * k / n; if (berth(qx, qz, liesAt(qx, qz))) { wlen = len * k / n; break; } } }
        if (!BT.walkOld) for (let r = 2 * Math.ceil(s.loa / 2); r <= wlen && s.tx === fx && s.tz === fz; r += 2) {
          const n = Math.max(8, Math.ceil(Math.PI * r));
          for (let k = 0; k < n; k++) { const a = hb + Math.PI * (1 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 2 / n);
            const qx = fx - Math.sin(a) * r, qz = fz + Math.cos(a) * r, L = liesAt(qx, qz);
            if (berth(qx, qz, L) && open(qx, qz)) { s.tx = qx; s.tz = qz; lies = L; break; } }
        }
      }
      if (s.tx === fx && s.tz === fz) {
        const vx = px - s.tx, vz = pz - s.tz;            // r424: toward her row's place on the fairway, where she has one
        const len = Math.hypot(vx, vz), n = Math.max(1, Math.ceil(len / 25));
        for (let k = 1; k <= n; k++) {
          const px = s.tx + vx * k / n, pz = s.tz + vz * k / n, L = liesAt(px, pz);
          if (berth(px, pz, L)) { s.tx = px; s.tz = pz; lies = L; break; }
        }
      }
      s.shore = { from: [fx, fz], to: [s.tx, s.tz], via: [px, pz] };
    }
    /* r398: TWO SHIPS DO NOT LIE IN THE SAME WATER. A line pressed back off a shore put up to a score of hulls on one point (98 pairs of
       one hull inside another at Myeongnyang); a ship whose berth is taken has the nearest one that is afloat and clear. */
    const x0 = s.tx, z0 = s.tz;
    /* r439: a berth the ground moved her to is a berth she chose, and she chose it clear of the swing of the ships already riding there
       (Falconer's "a proper distance from the shore and other vessels"), and off their cables; so is a station beside such a berth. Two ships that both
       keep their stations in the record's formation are not tested against each other here: that is FOR r440. */
    const swings = (A, q) => !anc || BT.swingOld || !q.s.anchor || !(s.shore || q.s.shore)
      || (btSwingFoul(s, lies, A, q.s, q.h, q.s.anchor) <= 0 && btOverCable(s, lies, A, q.s, q.h) <= 0 && btOverCable(q.s, q.h, q.s.anchor, s, lies) <= 0);
    const clear = () => { if (anc) lies = liesAt(s.tx, s.tz);
      const A = anc ? btAnchorOf(s, s.tx, s.tz, lies) : null;
      return !set.some(q => btFoul(s, lies, q.s, q.h) > 0 || !swings(A, q)) && (!BT.shoreGrid || berth(s.tx, s.tz, lies)); };
    const RS = BT.sepOld ? 4 : 2;                     // r436: BT.sepOld restores r398's ring for the A/B probe
    for (let r = RS; r <= 900 && !clear(); r += RS) {
      const n = BT.sepOld ? Math.max(8, Math.round(r * 0.8)) : Math.max(8, Math.ceil(Math.PI * r));
      for (let k = 0; k < n; k++) { const a = h + Math.PI * (1 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 2 / n);      // from right astern outward, either side
        s.tx = x0 - Math.sin(a) * r; s.tz = z0 + Math.cos(a) * r; if (clear()) break; }
      if (!clear()) { s.tx = x0; s.tz = z0; }
    }
    if (anc) lies = liesAt(s.tx, s.tz);
    s.sep = s.tx !== x0 || s.tz !== z0 ? { from: [x0, z0], to: [s.tx, s.tz] } : null;   // r436: the move the other hulls made (A-SEPSTEP)
    s.lh = lies;
    s.anchor = anc ? btAnchorOf(s, s.tx, s.tz, lies) : null;        // r439: read by the audit (A-SWING)
    set.push({ s, h: lies });
    /* r417: she starts at the speed through the water that keeps her on station: the fleet's way less the stream, along her head */
    if (snap) {
      const sv = btStreamHere(s.tx, s.tz), sX = sv ? sv[0] : -Math.sin(BT.curTo) * BT.curMs, sZ = sv ? sv[1] : Math.cos(BT.curTo) * BT.curMs;
      s.x = s.tx; s.z = s.tz; s.hd = lies; s.spd = s.thru = Math.max(0, -Math.sin(s.hd) * (BT.wayX - sX) + Math.cos(s.hd) * (BT.wayZ - sZ));
    }
  });
}

/* ── r424: A FLEET IN A STRAIT STANDS IN FILE ALONG ITS FAIRWAY ─────────────────────────────────────────────────────────────
   A day may string one fleet's rows out from its front back to a place the record names (`file`: side, lon, lat, w). At
   Myeongnyang the Japanese came out of the neck of Uldolmok a few ships at a time, so on the battle days the vanguard's front
   stands at the day's range from the Korean line and its rear in the neck, 1.4 km from the Korean anchor. Until r424 its eight
   rows stood 60 m apart within 450 m of its front, all of them in the basin, so the ebb's six knots through the neck had no ship
   to carry back through the fleet.
   The fairway is the cheapest way through the stream field's wet cells (50 m), each step costing its length times
   1 + 9/c², c the cell's distance to the nearest land in cells: it keeps to mid-channel, and through the neck, 293 m wide,
   it runs down the middle. Smoothed over five cells, with its two ends exact. A day with no field is a straight line.
   Each row stands at its share of the fairway's length, the first at the formation's `back`; each ship stands across the
   fairway at her place across the front, and a station on land is taken back toward the row's place, mid-channel. */
function btFile(d) {
  const f = d && d.file;
  if (!f || !BT.sep) return null;
  const R = 6371000.0, la = f.lat * Math.PI / 180;
  const tx = -(f.lon * Math.PI / 180 - BT.dayLonR) * R * Math.cos(la), tz = (la - BT.dayLatR) * R;
  const ox = f.side ? BT.sep.x : 0, oz = f.side ? BT.sep.z : 0;
  let pts = [[ox, oz], [tx, tz]];
  const S = BT.strm;
  if (S) {
    const N = S.N, C = S.cell, W = S.wet, clr = new Float32Array(N * N).fill(1e9), q = [];
    for (let k = 0; k < N * N; k++) if (!W[k]) { clr[k] = 0; q.push(k); }
    for (let h = 0; h < q.length; h++) { const k = q[h], i = k % N, j = (k / N) | 0;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + di, jj = j + dj, n = jj * N + ii;
        if (ii >= 0 && jj >= 0 && ii < N && jj < N && clr[n] > clr[k] + 1) { clr[n] = clr[k] + 1; q.push(n); } } }
    const cellOf = (x, z) => { const i = Math.floor((x - S.x0) / C), j = Math.floor((z - S.z0) / C);
      if (i < 0 || j < 0 || i >= N || j >= N) return -1;
      let b = -1, bd = 1e9;                                       // the nearest wet cell, should the point lie on land
      for (let r = 0; r < 6 && b < 0; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
        const ii = i + di, jj = j + dj, n = jj * N + ii; if (ii < 0 || jj < 0 || ii >= N || jj >= N || !W[n]) continue;
        if (di * di + dj * dj < bd) { bd = di * di + dj * dj; b = n; } }
      return b; };
    const a = cellOf(ox, oz), z = cellOf(tx, tz);
    if (a >= 0 && z >= 0) {
      const cost = new Float64Array(N * N).fill(Infinity), from = new Int32Array(N * N).fill(-1), H = [];
      const push = (k, c) => { H.push([c, k]); let i = H.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } };
      const pop = () => { const t = H[0], e = H.pop(); if (H.length) { H[0] = e; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i;
        if (l < H.length && H[l][0] < H[m][0]) m = l; if (r < H.length && H[r][0] < H[m][0]) m = r; if (m === i) break; [H[m], H[i]] = [H[i], H[m]]; i = m; } } return t; };
      cost[a] = 0; push(a, 0);
      while (H.length) { const [c, k] = pop(); if (c > cost[k]) continue; if (k === z) break;
        const i = k % N, j = (k / N) | 0;
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue;
          const ii = i + di, jj = j + dj, n = jj * N + ii; if (ii < 0 || jj < 0 || ii >= N || jj >= N || !W[n]) continue;
          const nc = c + Math.hypot(di, dj) * (1 + 9 / (clr[n] * clr[n]));
          if (nc < cost[n]) { cost[n] = nc; from[n] = k; push(n, nc); } } }
      if (from[z] >= 0 || z === a) {
        const cells = []; for (let k = z; k >= 0; k = from[k]) cells.unshift([S.x0 + (k % N + 0.5) * C, S.z0 + (((k / N) | 0) + 0.5) * C]);
        const sm = cells.map((p, i) => { let x = 0, zz = 0, n = 0; for (let o = -2; o <= 2; o++) { const c = cells[Math.min(cells.length - 1, Math.max(0, i + o))]; x += c[0]; zz += c[1]; n++; } return [x / n, zz / n]; });
        pts = [[ox, oz], ...sm.slice(1, -1), [tx, tz]];
      }
    }
  }
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { side: f.side, pts, cum, L: cum[cum.length - 1], to: [tx, tz] };
}
/* [x, z, ux, uz]: the point `at` metres along the fairway, and the way it runs there (unit, over 120 m) */
function btFileAt(FI, at) {
  const pt = a => { a = Math.max(0, Math.min(FI.L, a)); let i = 1; while (i < FI.cum.length - 1 && FI.cum[i] < a) i++;
    const s = FI.cum[i] - FI.cum[i - 1], u = s > 0 ? (a - FI.cum[i - 1]) / s : 0, p = FI.pts[i - 1], q = FI.pts[i];
    return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; };
  const P = pt(at), A = pt(at - 60), B = pt(at + 60), m = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
  return [P[0], P[1], (B[0] - A[0]) / m, (B[1] - A[1]) / m];
}

/* r415: A SHIP AT ANCHOR LIES TO THE PULL ON HER. The stream drags on her underwater body and the wind on her topsides and rig;
   she swings until her cable leads into the sum, so her head points into it. The pull of each is its dynamic pressure on the area
   it meets: water 1025·U², air 1.2·V² on three times the area (a hull with her castles and rig above water presents about three
   times her underwater profile: an assumption, not a source, and streamProvenance says so).
   So a two-knot stream (1,050 Pa) outweighs a force-5 breeze (315 Pa) and she lies tide-rode; in slack water she lies to the wind.
   Until r415 an anchored ship lay on the fleet's heading, which at Calais was the track's bearing, south, toward the shore. */
/* ── r416: A SHIP AT ANCHOR HAS HER CANVAS FURLED ──────────────────────────────────────
   A ship riding to her cable sets no sail: her square sails are clewed up and furled on their yards, and her lateen and
   sprit sails are handed. That is the class practice, and it is what the anchored day itself says: on 7 August the Armada
   lay at anchor in Calais Roads until the fireships came down, and cut its cables to make sail. Until this round every
   fleet's canvas was built once, in btOpen, from the fleet's own `furled`, so both fleets lay at anchor off Calais on 6 and
   7 August with every sail set. Each model now gets a second, furled build, made the first time a day puts its fleet at
   anchor (so a day under way pays nothing for it), and each ship carries both and shows the one her day calls for. A fleet
   whose record is furled on every day keeps its one build. Most of the heeling moment is the canvas, so a furled ship
   heels on her windage alone (heelK 0.2), as a furled fleet always has. */
function btCanvas() {
  BT.ships.forEach(s => {
    const furl = !s.fleetFurled && btAnchored(s);
    if (furl && !s.furl) {
      const K = s.K;
      if (!K.furlProto) {
        K.furlProto = window.SHIPS_HULL.buildShip(K.ves.hull, { furled: true, fleet: true });
        window.SHIPS_HULL.castShadows(K.furlProto);
        K.fk = 0;
      }
      const f = ++K.fk === 1 ? K.furlProto : K.furlProto.clone();
      f.rotation.y = Math.PI / 2;
      f.position.y = -(K.furlProto.userData.waterlineY || 0);
      s.obj.add(f); s.furl = f;
    }
    if (s.furl) { s.furl.visible = furl; s.set.visible = !furl; }
    s.heelK = furl || s.fleetFurled ? 0.2 : 1;
  });
}
function btAnchored(s) { return BT.anc.length > 0 && BT.anc.indexOf(s.side) >= 0; }
/* r423: `sv` is the stream under her [west, north] m/s (btStreamHere); with none she takes the day's stream, uniform */
function btRides(sv) {
  const a = 1.2 * 3 * BT.tws * BT.tws, wTo = (BT.wind + 180) * Math.PI / 180;
  let fx, fz;
  if (sv) { const m = 1025 * Math.hypot(sv[0], sv[1]); fx = m * sv[0]; fz = m * sv[1]; }
  else { const w = 1025 * BT.curMs * BT.curMs; fx = -Math.sin(BT.curTo) * w; fz = Math.cos(BT.curTo) * w; }
  fx -= Math.sin(wTo) * a; fz += Math.cos(wTo) * a;
  return Math.atan2(fx, -fz);                         // the bearing of -F: x is WEST, so bearing = atan2(-(-fx), -fz)
}

/* r398: a heading she can lie on. A ship with nothing but sails, put head to the wind, falls to the nearer limb of her beat; one
   with oars or an engine lies as she is put. */
function btLies(s, want) {
  let rw = (want * 180 / Math.PI - BT.wind) % 360;
  if (rw > 180) rw -= 360; if (rw < -180) rw += 360;
  return polarSpeed(s.P, BT.tws, rw) > 0 ? want : (BT.wind + (rw < 0 ? -1 : 1) * polarBeat(s.P, BT.tws)) * Math.PI / 180;
}

/* r412: A HULL IS AFLOAT WHEN ALL OF HER IS. The station and the step tested the ship's centre alone, so a 40 m galley could lie with her
   bow on an islet (action-lepanto, 7 October; 9 days in three battles). Her waterplane is read at fifteen points, ends and beam ends
   among them: the highest ground under her, and afloat = the centre in her draught and all of her half a metre under the water. */
/* r437: and her ends as drawn. hull.loa leaves out what stands past the stem and the sternpost: a galley's spur, 4.7 m on the galleass,
   a galleon's head, the rudder. Galley 52 lay with the waterplane's forward corners 0.53 m under the water and her spur over the islet's
   beach. The drawn stem and stern are read on her centreline, under the same half metre. BT.footOld restores the old test, oars and ends both. */
/* r442: A LINE IS READ AT THE METRE. The hull's sides and centreline and each blade line were read at five stations, a quarter of the
   line apart: 6.4 m along a sekibune's oar bank, 12 m along a carrack's side. The ground under them is bilinear over the patch's 20 m
   cells and peaks where a line crosses a cell edge, so a ridge could stand between two stations. At Myeongnyang from mid-morning on
   26 October Japanese ship 20's port blades lay 0.66 m under the water at every station and 0.13 m ABOVE it 2.3 m abaft her centre.
   btLineTop reads a line at n + 1 stations; the fine read takes n = 4 * ceil(length / 4), under a metre apart, and the five old stations
   are among them, so a berth the old read refuses the new one refuses too. btAfloat and btAground read the five first and the rest only
   for a berth that passes them. BT.lineOld restores the five.
   Read at the metre on every test, a day change took 3-4 times as long (Myeongnyang 26 October 114 -> 333 ms), nearly all of it on
   ships in open water. btLineBound costs about what the five stations cost: the ground in a cell of the raster is never higher than its
   highest node, so the highest node in the grid box of each stretch between two stations is a ceiling on the ground along that stretch,
   tide included. A line whose ceiling lies under the half metre is clear and the metre read is not needed. Off the patch, and within
   1500 m of its edge where btShoreElev blends the two, the wide grid's nodes bound it too: a blend of two grids is no higher than the
   higher of them. Between two metre stations a ridge can stand above both by half the slope; the half metre covers a slope of 1 in 1. */
function btBoxMax(G, W, H, T, x0, y0, x1, y1) {
  let t = -1e9; const c = (v, M) => Math.min(M - 1, Math.max(0, v));
  for (let j = c(Math.floor(Math.min(y0, y1)), H); j <= c(Math.ceil(Math.max(y0, y1)), H); j++)
    for (let i = c(Math.floor(Math.min(x0, x1)), W); i <= c(Math.ceil(Math.max(x0, x1)), W); i++) t = Math.max(t, G[j * W + i] - (T ? BT.tide * T[j * W + i] : 0));
  return t;
}
function btLineBound(x, z, d, u0, u1, vs) {
  const S = BT.shoreB, E = BT.wideB, R = 6371000, a = -Math.sin(d), c = Math.cos(d), D = 180 / Math.PI, T = BT.tide && BT.tideGrid; let t = -1e9;
  for (const v of vs) {
    const ll = u => { const la = BT.dayLatR + (z + c * u - a * v) / R; return [(BT.dayLonR - (x + a * u + c * v) / (R * Math.max(.05, Math.cos(la)))) * D, la * D]; },
      [o0, l0] = ll(u0), [o1, l1] = ll(u1);   // her stations lie on a straight line in degrees to a millionth of a cell over 50 m
    let pm = 0, px = 0, py = 0, qx = 0, qy = 0;
    for (let k = 0; k <= 4; k++) { const lon = o0 + (o1 - o0) * k / 4, lat = l0 + (l1 - l0) * k / 4,
        m = Math.min(Math.min(lon - S.lon0, S.lon1 - lon) * 111195 * Math.cos(lat / D), Math.min(lat - S.lat0, S.lat1 - lat) * 111195),
        fx = (lon - S.lon0) / (S.lon1 - S.lon0) * BT.shoreW - .5, fy = (1 - (lat - S.lat0) / (S.lat1 - S.lat0)) * BT.shoreH - .5,
        wx = E ? (lon - E.lon0) / (E.lon1 - E.lon0) * BT.wideW - .5 : 0, wy = E ? (1 - (lat - E.lat0) / (E.lat1 - E.lat0)) * BT.wideH - .5 : 0;
      if (!BT.wideGrid || !(wx > -.5 && wy > -.5 && wx < BT.wideW - .5 && wy < BT.wideH - .5)) t = Math.max(t, -30);
      if (k) { if (Math.max(pm, m) > -100) t = Math.max(t, btBoxMax(BT.shoreGrid, BT.shoreW, BT.shoreH, T, px, py, fx, fy));
        if (BT.wideGrid && Math.min(pm, m) < 1500) t = Math.max(t, btBoxMax(BT.wideGrid, BT.wideW, BT.wideH, null, qx, qy, wx, wy)); }
      pm = m; px = fx; py = fy; qx = wx; qy = wy; } }
  return t;
}
/* the line's highest ground; or, where the ceiling clears the half metre, the ceiling */
function btLineTop(x, z, d, u0, u1, vs, n) {
  if (!n) { if (BT.lineOld) n = 4; else { const b = btLineBound(x, z, d, u0, u1, vs); if (b <= -.5) return b; n = 4 * Math.ceil((u1 - u0) / 4); } }
  const a = -Math.sin(d), c = Math.cos(d); let t = -1e9;
  for (let k = 0; k <= n; k++) { const u = u0 + (u1 - u0) * k / n;
    for (const v of vs) t = Math.max(t, btElevLocal(x + (a * u + c * v), z + (c * u - a * v))); }
  return t;
}
function btHullTop(s, x, z, d, n) {
  const a = -Math.sin(d), c = Math.cos(d); let t = btLineTop(x, z, d, -s.loa / 2, s.loa / 2, [-s.beam / 2, 0, s.beam / 2], n);
  if (s.ends && !BT.footOld) for (const u of s.ends) t = Math.max(t, btElevLocal(x + a * u, z + c * u));
  return t;
}
/* r437: A GALLEY'S OARS ARE IN THE WATER TOO. Her waterplane is her beam, but her oars reach `room` across, 23-27 m on the Lepanto galleys and
   galleasses, and the rule never read under them. Galley 52 on 7 October lay with her hull 0.53 m clear of the islet off the Echinades and the
   blades of her inboard bank over ground 0.8 m above the water; five Japanese ships at Myeongnyang on 25 October lay with their blades on the
   point. The blades are read where the bank runs (oarU, measured off the built oars) at room/2 each side, five stations along it, and must lie
   under the same half metre of water as her hull. BT.footOld restores the hull-only test for the A/B probe and the audit's planted run. */
function btOarTop(s, x, z, d, n) {
  return !s.oarU || BT.footOld ? -1e9 : btLineTop(x, z, d, s.oarU[0], s.oarU[1], [-s.room / 2, s.room / 2], n);
}
/* r438: SHE FLOATS IN HER OWN DRAUGHT. The centre was tested in 2 m and the rest of her in half a metre, whatever she drew: a carrack
   built to 4.87 m and a sekibune to 1.29 m stood on the same ground. Her keel line is read at every metre where the built hull goes under the
   water (s.sole, measured off the body parts as built), and the ground there must lie under her depth at that metre. The result is the ground's
   height over her bottom, the highest along her: above 0 she is on it. BT.soleOld restores the 2 m centre for the A/B probe and the
   audit's planted run. The record gives galleys no margin beyond this: at Lepanto Barbarigo kept the League's left so close to the shore
   that the Ottoman right could not go round it, and Mehmed Siroco, who knew the depths, put galleys between his line and the coast. */
function btKeelTop(s, x, z, d) {
  if (!s.sole || BT.soleOld) return btElevLocal(x, z) + 2;
  const a = -Math.sin(d), c = Math.cos(d); let t = -1e9;
  for (let i = 0; i < s.sole.length; i += 2) { const [u, h] = s.sole[i]; t = Math.max(t, btElevLocal(x + a * u, z + c * u) + h); }
  const [u, h] = s.sole[s.sole.length - 1]; return Math.max(t, btElevLocal(x + a * u, z + c * u) + h);
}
/* how far she stands from floating: 0 or under is afloat, hull, blades and keel. Aground on the five stations, the figure is theirs (r442) */
function btAground(s, x, z, d) {
  const t = Math.max(btKeelTop(s, x, z, d), btHullTop(s, x, z, d, 4) + .5, btOarTop(s, x, z, d, 4) + .5);
  return t > 0 ? t : Math.max(t, btHullTop(s, x, z, d) + .5, btOarTop(s, x, z, d) + .5);
}
/* ── r443: A BERTH IN OPEN WATER IS CLEARED ON ONE CEILING ─────────────────────────────────────────────────────────────────
   btAfloat read forty to eighty points under a ship that lies a kilometre from any ground, and btSwingClear read them again on each of
   23 headings round her anchor: three quarters of a day change at Myeongnyang on 26 October went on btAfloat alone. The ground in a cell
   of the raster is never higher than the cell's highest node (r442), so the highest node in the grid box that holds all of her, her hull,
   blades, drawn ends and keel, is a ceiling on every point either test reads. Where that ceiling lies under her own test (half a metre for
   her lines, her depth for her keel, whichever is deeper) every read would pass, and the berth is clear on four corner conversions and a
   few reads. `btPyr` keeps the patch's nodes as a pyramid of block maxima (each level the maxima of 2 x 2 blocks of the one below), built
   once per patch, and a box is read at the finest level where it spans at most four blocks a side. The tide comes off intertidal nodes
   only (BTSHORE's rule), so at a rising tide the bare nodes are the ceiling and at a falling one the tide adds at most |tide| times the
   box's highest mark. The answer is the full test's, to the bit; the ceiling only spares the reads. BT.areaOld turns it off. */
function btPyr(G, W, H) {
  const L = [{ a: G, w: W, h: H }];
  for (;;) { const p = L[L.length - 1]; if (p.w <= 4 && p.h <= 4) return L;
    const w = (p.w + 1) >> 1, h = (p.h + 1) >> 1, a = new Float32Array(w * h);
    for (let j = 0; j < h; j++) { const j0 = 2 * j, j1 = Math.min(p.h - 1, j0 + 1);
      for (let i = 0; i < w; i++) { const i0 = 2 * i, i1 = Math.min(p.w - 1, i0 + 1);
        a[j * w + i] = Math.max(p.a[j0 * p.w + i0], p.a[j0 * p.w + i1], p.a[j1 * p.w + i0], p.a[j1 * p.w + i1]); } }
    L.push({ a, w, h }); }
}
/* the highest node in nodes [i0, i1] x [j0, j1] of the grid, or above it by at most the coarse level's blocks */
function btPyrMax(L, i0, j0, i1, j1) {
  let k = 0; while (k < L.length - 1 && ((i1 >> k) - (i0 >> k) > 3 || (j1 >> k) - (j0 >> k) > 3)) k++;
  const P = L[k]; let t = -1e9;
  for (let j = j0 >> k; j <= Math.min(P.h - 1, j1 >> k); j++) for (let i = i0 >> k; i <= Math.min(P.w - 1, i1 >> k); i++) t = Math.max(t, P.a[j * P.w + i]);
  return t;
}
/* the nodes btGridAt can read for any point with lon in [o0, o1] and lat in [l0, l1], as [i0, j0, i1, j1] */
function btNodeBox(W, H, B, o0, l0, o1, l1) {
  const cx = lon => Math.min(W - 1.001, Math.max(0, (lon - B.lon0) / (B.lon1 - B.lon0) * W - 0.5)),
        cy = lat => Math.min(H - 1.001, Math.max(0, (1 - (lat - B.lat0) / (B.lat1 - B.lat0)) * H - 0.5));
  return [Math.floor(cx(o0)), Math.floor(cy(l1)), Math.floor(cx(o1)) + 1, Math.floor(cy(l0)) + 1];
}
/* a ceiling on btElevLocal over the LOCAL box [x0, x1] x [z0, z1] */
function btAreaTop(x0, z0, x1, z1) {
  if (!BT.shoreGrid) return -30;
  const S = BT.shoreB, E = BT.wideGrid ? BT.wideB : null, R = 6371000.0, D = 180 / Math.PI, e = 1e-9;
  if (BT.pyrFor !== BT.shoreGrid) { BT.pyrFor = BT.shoreGrid; BT.pyrG = btPyr(BT.shoreGrid, BT.shoreW, BT.shoreH);
    BT.pyrT = BT.tideGrid ? btPyr(BT.tideGrid, BT.shoreW, BT.shoreH) : null; BT.pyrW = BT.wideGrid ? btPyr(BT.wideGrid, BT.wideW, BT.wideH) : null; }
  let o0 = 1e9, o1 = -1e9; const l0 = (BT.dayLatR + z0 / R) * D - e, l1 = (BT.dayLatR + z1 / R) * D + e;
  for (const z of [z0, z1]) { const la = BT.dayLatR + z / R;   // btElevLocal's own conversion; lon is monotone in x and in cos(lat)
    for (const x of [x0, x1]) { const lo = (BT.dayLonR - x / (R * Math.max(0.05, Math.cos(la)))) * D; o0 = Math.min(o0, lo); o1 = Math.max(o1, lo); } }
  o0 -= e; o1 += e;
  const inBox = B => o0 > B.lon0 && o1 < B.lon1 && l0 > B.lat0 && l1 < B.lat1, hits = B => o1 > B.lon0 && o0 < B.lon1 && l1 > B.lat0 && l0 < B.lat1;
  let t = -1e9;
  if (hits(S)) { const [i0, j0, i1, j1] = btNodeBox(BT.shoreW, BT.shoreH, S, o0, l0, o1, l1);
    t = btPyrMax(BT.pyrG, i0, j0, i1, j1);
    if (BT.tide < 0 && BT.pyrT) t -= BT.tide * btPyrMax(BT.pyrT, i0, j0, i1, j1); }
  let m = 1e9;   // how far inside the patch the box lies, at its nearest corner: btShoreElev's blend runs over the first 1500 m
  if (inBox(S)) for (const lo of [o0, o1]) for (const la of [l0, l1])
    m = Math.min(m, Math.min(lo - S.lon0, S.lon1 - lo) * 111195 * Math.cos(la / D), Math.min(la - S.lat0, S.lat1 - la) * 111195);
  if (!inBox(S) || (E && m < 1500)) {
    if (E && hits(E)) { const [i0, j0, i1, j1] = btNodeBox(BT.wideW, BT.wideH, E, o0, l0, o1, l1); t = Math.max(t, btPyrMax(BT.pyrW, i0, j0, i1, j1)); }
    if (!E ? !inBox(S) : !inBox(E)) t = Math.max(t, -30); }
  return t - (BT.ceilLow || 0);   // ceilLow: the audit's planted fault, a ceiling that many metres under the ground; 0 in the app
}
/* her reach from her centre along her length and across it, every point the afloat test reads included; and the depth her test asks */
function btReach(s) {
  if (s.reach) return s.reach;
  let A = s.loa / 2, B = s.beam / 2, need = Math.max(.5, s.soleMid || 2, s.sole ? 0 : 2);
  for (const u of s.ends || []) A = Math.max(A, Math.abs(u));
  if (s.oarU) { A = Math.max(A, Math.abs(s.oarU[0]), Math.abs(s.oarU[1])); B = Math.max(B, s.room / 2); }
  for (const [u, h] of s.sole || []) { A = Math.max(A, Math.abs(u)); need = Math.max(need, h); }
  return s.reach = { A, B, need };
}
/* true where the ceiling over all of her clears her test: btAfloat would read every point and pass */
function btClearAt(s, x, z, d) {
  const { A, B, need } = btReach(s), sa = Math.abs(Math.sin(d)), ca = Math.abs(Math.cos(d)), hx = sa * A + ca * B, hz = ca * A + sa * B;
  return btAreaTop(x - hx, z - hz, x + hx, z + hz) + (BT.soleOld ? Math.max(need, 2) : need) <= 0;   // BT.soleOld reads every keel point 2 m down
}
/* the centre first: most berths a search tries fail there, and it costs one read where the whole test costs forty */
function btAfloat(s, x, z, d) {
  if (btElevLocal(x, z) + (s.sole && !BT.soleOld ? s.soleMid : 2) > 0) return false;
  if (!BT.areaOld && btClearAt(s, x, z, d)) return true;   // r443
  return btHullTop(s, x, z, d, 4) <= -.5 && btOarTop(s, x, z, d, 4) <= -.5 && btKeelTop(s, x, z, d) <= 0 && btHullTop(s, x, z, d) <= -.5 && btOarTop(s, x, z, d) <= -.5;
}

/* ── r439: A SHIP AT ANCHOR NEEDS ROOM TO SWING ─────────────────────────────────────────────────────────────────────────────
   A ship at anchor does not stay where she is: she lies at the end of her cable, and when the tide turns she swings round her anchor
   to lie on its other side. Falconer (1769) defines her berth as "the extent of the space in which she ranges at the length of her
   cables", at "a proper distance from the shore and other vessels". Until r439 an anchored ship's berth was tested where she lay
   and on no other heading, and at Myeongnyang on 26 October the three ships at the south-west end of the Korean line lay where the
   turn of the stream would have put them 1.2-9.3 m onto the ground under their keels.
   Her anchor lies ahead of her stem by the cable's run along the bottom. The cable veered is `scope` times the water at her stem
   (battles.json, anchoring.scopeProvenance), and its run is what that leaves after the depth. She is afloat in her berth when she is afloat,
   on her own keel, oars and ends, at every 15 degrees round that anchor. BT.swingOld restores the test where she lies alone. */
function btScope() { const A = BT.spec && BT.spec.anchoring; return A && isFinite(A.scope) ? A.scope : 5; }
/* ── r440: A SHIP MOORED ON TWO ANCHORS SWINGS ROUND HER HAWSE ───────────────────────────────────────────────────────────────
   On Sunday 7 August, "the wind freshened, the current also running strongly, and each of our ships put out two anchors" (Calendar
   of State Papers, Spain, vol. 4). Falconer (1769, MOORING): "wherever a tide ebbs and flows, it is usual to carry one anchor out
   towards the flood, and another towards the ebb, particularly where there is little room to range about". Moored so, she lies with
   her hawse between the two anchors, each cable veered to the scope, and when the tide turns she rides to the other cable: she
   swings round her hawse, in a circle her own length across, where on one anchor she swings round the anchor at the length of
   her cable. A day lists the sides moored so (`moor`); the anchor this returns is then her hawse, and the fifth number is the run
   of each cable along the bottom, one ahead of her hawse up the stream and one astern of it down the stream. The record does not
   say how the Armada laid its second anchor (battles.json, anchoring.moorContested). BT.moorOld swings her round one. */
function btMoored(s) { return !BT.moorOld && BT.moor.indexOf(s.side) >= 0; }
function btAnchorOf(s, x, z, d) {
  const fx = -Math.sin(d), fz = Math.cos(d), dep = Math.max(.5, -btElevLocal(x + fx * s.loa / 2, z + fz * s.loa / 2)), L = btScope() * dep;
  const run = Math.sqrt(L * L - dep * dep), r = btMoored(s) ? 0 : run;
  return [x + fx * (r + s.loa / 2), z + fz * (r + s.loa / 2), r + s.loa / 2, L, r ? 0 : run];   // her centre from her anchor (or hawse)
}
/* the ground over her bottom at the first heading round her anchor where she would take it (above 0), or the highest if none */
function btSwing(s, x, z, d) {
  const [ax, az, r] = btAnchorOf(s, x, z, d); let t = -1e9;
  for (let k = 1; k < 24 && t <= 0; k++) { const h = d + k * Math.PI / 12; t = Math.max(t, btAground(s, ax + Math.sin(h) * r, az - Math.cos(h) * r, h)); }
  return t;
}
/* ── r441: A BERTH IS REFUSED ON ITS CHEAPEST READ FIRST ─────────────────────────────────────────────────────────────────────
   btPlace asks of a berth only whether her swing is clear, and most berths it tries near a point fail somewhere in it. btSwing reads
   about forty points of keel, hull and oars on each heading before it turns to the next, so a berth that fails at 105 degrees cost
   seven headings in full: at Myeongnyang on 26 October a day change took 280 ms. btSwingClear reads first, on every heading, the one
   keel point btKeelTop reads nearest her centre, then her whole keel on every heading; the ground above either puts her on the ground
   in btAground too, so the answer is btSwing's to the sign, and the full test runs only for a berth that passes both. Measured on
   26 October, 16,550 berths fail on the first read, and every one of the 2,850 that passed it and failed the full test failed on
   her keel. The audit keeps btSwing. */
function btSwingClear(s, x, z, d) {
  if (!BT.areaOld && btSwingArea(s, x, z, d)) return true;
  return !btSwingRefused(s, x, z, d) && btSwingRest(s, x, z, d);
}
/* r443: her whole swing under one ceiling: the disc round her anchor that holds every point she reads on every heading. Her berth is on
   the disc too (she lies at the cable's end now as on every heading), so a berth this clears is afloat as well */
function btSwingArea(s, x, z, d) {
  const [ax, az, r] = btAnchorOf(s, x, z, d), { A, B, need } = btReach(s), q = r + Math.hypot(A, B);
  return btAreaTop(ax - q, az - q, ax + q, az + q) + (BT.soleOld ? Math.max(need, 2) : need) <= 0;
}
/* r441's first read: the keel point nearest her centre on every heading; true where one of them is on the ground */
function btSwingRefused(s, x, z, d) {
  if (!s.sole || BT.soleOld) return false;
  if (s.soleK === undefined) { let b = s.sole.length - 1;
    for (let i = 0; i < s.sole.length; i += 2) if (Math.abs(s.sole[i][0]) < Math.abs(s.sole[b][0])) b = i; s.soleK = b; }
  const [u, hh] = s.sole[s.soleK], [ax, az, r] = btAnchorOf(s, x, z, d);
  for (let k = 1; k < 24; k++) { const h = d + k * Math.PI / 12, cx = ax + Math.sin(h) * r, cz = az - Math.cos(h) * r;
    if (btElevLocal(cx - Math.sin(h) * u, cz + Math.cos(h) * u) + hh > 0) return true; }
  return false;
}
/* the rest: her whole keel on every heading, then the five stations of each line, then btSwing */
function btSwingRest(s, x, z, d) {
  if (s.sole && !BT.soleOld) { const [ax, az, r] = btAnchorOf(s, x, z, d);
    for (let k = 1; k < 24; k++) { const h = d + k * Math.PI / 12; if (btKeelTop(s, ax + Math.sin(h) * r, az - Math.cos(h) * r, h) > 0) return false; }
  }
  if (!BT.lineOld) { const [ax, az, r] = btAnchorOf(s, x, z, d);   // r442: and the five stations of each line on every heading, before the metre read on any
    for (let k = 1; k < 24; k++) { const h = d + k * Math.PI / 12, cx = ax + Math.sin(h) * r, cz = az - Math.cos(h) * r;
      if (btHullTop(s, cx, cz, h, 4) > -.5 || btOarTop(s, cx, cz, h, 4) > -.5) return false; } }
  return btSwing(s, x, z, d) <= 0;
}
/* r439: two ships at anchor in one stream swing together, each round her own anchor, and the depth they must clear is how far their hulls
   overlap at the worst heading of the swing (btFoul's measure), or 0. Two ships of one length on one scope keep the distance between
   their centres through the swing, but their hulls turn with it: two abeam, closer than a ship's length, lie end to end a quarter
   of the way round and overlap (r440). A short ship and a long one, or a shallow berth and a deep one, also close the distance. */
function btSwingFoul(a, ah, A, b, bh, B) {
  if (Math.hypot(A[0] - B[0], A[1] - B[1]) > A[2] + B[2] + (a.loa + b.loa) / 2) return 0;
  let w = 0;
  for (let k = 0; k < 24; k++) { const t = ah + k * Math.PI / 12;
    w = Math.max(w, btFoul({ tx: A[0] + Math.sin(t) * A[2], tz: A[1] - Math.cos(t) * A[2], loa: a.loa, beam: a.beam, room: a.room }, t,
                           { tx: B[0] + Math.sin(t) * B[2], tz: B[1] - Math.cos(t) * B[2], loa: b.loa, beam: b.beam, room: b.room }, t)); }
  return w;
}
/* r439: how far b's hull lies over a's cable, which runs in plan from a's stem to her anchor A: metres inside, or 0 */
function btOverCable(a, ah, A, b, bh) {
  const fx = -Math.sin(ah), fz = Math.cos(ah), hx = a.tx + fx * a.loa / 2, hz = a.tz + fz * a.loa / 2, m = A[4] || 0, L = m || Math.hypot(A[0] - hx, A[1] - hz);
  let w = 0;      // r440: moored, her cables run both ways from her hawse, `m` each
  for (const u of [-.5, -.25, 0, .25, .5]) { const qx = b.tx - Math.sin(bh) * u * b.loa, qz = b.tz + Math.cos(bh) * u * b.loa;
    const t = Math.max(-m, Math.min(L, (qx - hx) * fx + (qz - hz) * fz));
    w = Math.max(w, b.beam / 2 - Math.hypot(qx - hx - fx * t, qz - hz - fz * t)); }
  return w;
}

/* elevation under a LOCAL point, from the battle's own shore raster; -30 where there is no
   data, which is open sea for every purpose this serves */
function btElevLocal(x, z) {
  if (!BT.shoreGrid) return -30;
  const R = 6371000.0;
  const lat = BT.dayLatR + z / R;
  const lon = BT.dayLonR - x / (R * Math.max(0.05, Math.cos(lat)));
  return btShoreElev(lon * 180 / Math.PI, lat * 180 / Math.PI);
}
function btGridAt(G, W, H, B, lonDeg, latDeg) {
  const u = (lonDeg - B.lon0) / (B.lon1 - B.lon0);
  const v = (latDeg - B.lat0) / (B.lat1 - B.lat0);
  if (u <= 0 || u >= 1 || v <= 0 || v >= 1) return null;
  const x = Math.min(W - 1.001, Math.max(0, u * W - 0.5));
  const y = Math.min(H - 1.001, Math.max(0, (1 - v) * H - 0.5));
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const a = G[yi * W + xi] * (1 - fx) + G[yi * W + xi + 1] * fx;
  const b = G[(yi + 1) * W + xi] * (1 - fx) + G[(yi + 1) * W + xi + 1] * fx;
  return a * (1 - fy) + b * fy;
}
/* r407: BTSHORE.chunk.glsl's rule. The wide patch outside the fine one; inside, the fine takes over across 1.5 km */
/* r421: WHAT THE CAMERA ORBITS, in local metres. `null` is fleet 0's centre, the origin. `{ fire: true }` is the
   middle of the fireship line where it burns now (it drifts with the wind and the stream), or the origin on a day
   with no fireships. `{ lon, lat }` is a fixed place, carried into the day's frame as btElevLocal carries it out:
   +x is WEST, so a place east of the anchor has negative x. */
function btTarget() {
  const T = BT.tgt;
  if (!T) return [0, 0];
  if (T.fire) {
    const F = BT.fire && BT.fire.on ? BT.fire.ships.filter(f => isFinite(f.x)) : [];
    if (!F.length) return [0, 0];
    return [F.reduce((q, f) => q + f.x, 0) / F.length, F.reduce((q, f) => q + f.z, 0) / F.length];
  }
  const R = 6371000.0, lat = T.lat * Math.PI / 180;
  return [-(T.lon * Math.PI / 180 - BT.dayLonR) * R * Math.cos(lat), (lat - BT.dayLatR) * R];
}
/* ── r422: THE STREAM RUNS FASTER WHERE THE STRAIT IS NARROWER ─────────────────────────────────────────────────────────────────
   The day's rate (ck) is the stream in the basin at the day's anchor. The water that passes the basin passes the neck, so where the
   strait narrows it runs faster, and it turns with the channel. The field is the flow of an ideal fluid of one depth through the
   wet cells of the shore raster: a potential phi with laplacian 0 on the water, no flow through land, and the day's stream, uniform
   along its set, where the grid's edge is water. The velocity is grad phi, scaled so the anchor runs at ck. It is r420's step from
   the neck's rate to the basin's (335 m against 920 m, equal depths) taken at every point, with islands that split the flow and
   bends that turn it. Only a battle whose record makes its stream a flow through a strait has one (`streamSections`); off Calais
   the stream is the Channel's tide, set along an open coast.
   BT.strm.F holds the rate over ck on 128 cells of 50 m square about the anchor, and D its direction; SEA_FRAG reads both as
   uStream to draw the race. Solved by successive over-relaxation, red and black, until the largest change is under a millimetre. */
const STRM_N = 128, STRM_CELL = 50;
const STRM_CACHE = new Map();
function btStreamField(d) {
  const sp = BT.spec, U = BT.sea && BT.sea.material.uniforms;
  BT.strm = null;
  if (U && U.uStreamB) U.uStreamB.value.set(0, 0, 0, 0);
  if (!sp || !sp.streamSections || !d || !BT.shoreGrid || !(BT.curMs > 0)) return null;
  /* r425: the edge is driven along the RECORD's set (d.cs), not BT.curTo, which this function replaces with the anchor's set */
  /* ── r428: THE FIELD'S BOX STANDS ON THE CHART, NOT ON THE DAY'S POINT ─────────────────────────────────────────────────────────
     The box was centred on the day's point (d.lon, d.lat). The field is an ideal flow driven at the box's edges, so where the box's
     edges cut the coast decides part of the answer: moving Myeongnyang's point 230 m along the Korean line in r428 re-solved the
     water on a shifted box and turned the stream at ship 0's berth 17 degrees and slowed it at ship 12's by 0.58 kn, with the
     ships, the neck's rate and the coast all unchanged. A battle with a field names where its box stands (`streamBox`, lon/lat
     of the centre); the box is laid there, in the day's local metres, and every day of the battle solves the same cells. A
     battle without it keeps the day's point. */
  const N = STRM_N, C = STRM_CELL, to = d.cs * Math.PI / 180, sx = -Math.sin(to), sz = Math.cos(to);
  const SB = sp.streamBox, Rb = 6371000.0;
  const bx = SB ? -(SB.lon - d.lon) * Math.PI / 180 * Rb * Math.cos(SB.lat * Math.PI / 180) : 0, bz = SB ? (SB.lat - d.lat) * Math.PI / 180 * Rb : 0;
  const x0 = bx - N * C / 2, z0 = bz - N * C / 2;
  const key = [sp.id, d.lon, d.lat, to, bx, bz].join();
  let S = STRM_CACHE.get(key);
  if (!S) {
    const R = 6371000.0, lonA = d.lon * Math.PI / 180, latA = d.lat * Math.PI / 180;
    const wet = new Uint8Array(N * N), P = new Float64Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = x0 + (i + 0.5) * C, z = z0 + (j + 0.5) * C, lat = latA + z / R;
      const e = btShoreElev((lonA - x / (R * Math.max(0.05, Math.cos(lat)))) * 180 / Math.PI, lat * 180 / Math.PI);
      const k = j * N + i; wet[k] = e <= 0 ? 1 : 0; P[k] = x * sx + z * sz;   // the uniform stream's potential, the edge's condition and the start
    }
    const om = 2 / (1 + Math.sin(Math.PI / N));
    let it = 0, big = 1;
    for (; it < 4000 && big > 1e-3; it++) {
      big = 0;
      for (let c = 0; c < 2; c++) for (let j = 1; j < N - 1; j++) for (let i = 1 + ((j + c) & 1); i < N - 1; i += 2) {
        const k = j * N + i; if (!wet[k]) continue;
        let a = 0, n = 0;
        if (wet[k - 1]) { a += P[k - 1]; n++; } if (wet[k + 1]) { a += P[k + 1]; n++; }
        if (wet[k - N]) { a += P[k - N]; n++; } if (wet[k + N]) { a += P[k + N]; n++; }
        if (!n) continue;
        const dp = om * (a / n - P[k]); P[k] += dp; if (Math.abs(dp) > big) big = Math.abs(dp);
      }
    }
    /* the velocity, cell by cell, from the wet neighbours on each axis */
    const F = new Float32Array(N * N), Dx = new Float32Array(N * N), Dz = new Float32Array(N * N);
    const g = (k, o, ok) => ok && wet[k + o] ? 1 : 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i; if (!wet[k]) continue;
      const l = g(k, -1, i > 0), r = g(k, 1, i < N - 1), b = g(k, -N, j > 0), t = g(k, N, j < N - 1);
      const gx = l + r ? ((r ? P[k + 1] : P[k]) - (l ? P[k - 1] : P[k])) / ((l + r) * C) : 0;
      const gz = b + t ? ((t ? P[k + N] : P[k]) - (b ? P[k - N] : P[k])) / ((b + t) * C) : 0;
      F[k] = Math.hypot(gx, gz); if (F[k] > 0) { Dx[k] = gx / F[k]; Dz[k] = gz / F[k]; }
    }
    /* a land cell takes its wet neighbours' mean, so the texture's filtering does not pull the race down at the bank */
    const fill = wet.slice();
    for (let pass = 0; pass < 3; pass++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i; if (fill[k]) continue; let a = 0, ax = 0, az = 0, n = 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const ii = i + di, jj = j + dj, q = jj * N + ii; if (ii < 0 || jj < 0 || ii >= N || jj >= N || !fill[q] || fill[q] === 3 + pass) continue;
        a += F[q]; ax += Dx[q]; az += Dz[q]; n++;
      }
      if (n) { F[k] = a / n; const m = Math.hypot(ax, az) || 1; Dx[k] = ax / m; Dz[k] = az / m; fill[k] = 3 + pass; }
    }
    S = { F, Dx, Dz, wet, N, x0, z0, cell: C, it, resid: big };
    const f0 = btStrmLerp(S, S.F, 0, 0);
    if (!(f0 > 0)) return null;
    for (let k = 0; k < N * N; k++) F[k] /= f0;                       // the anchor runs at the day's rate
    STRM_CACHE.set(key, S);
  }
  BT.strm = Object.assign({ day: d }, S);
  /* ── r426: THE RATE IS PINNED WHERE IT WAS MEASURED ───────────────────────────────────────────────────────────────────────────
     KHOA's hindcast is a rate at the neck of Uldolmok (streamAt), and a day carries it as `cn`, knots at that hour. The field is
     scaled so that it runs at `cn` there, and the day's rate at the anchor (BT.curMs, which the header gives) is read off the field.
     Until r426 the field was scaled so the anchor ran at `ck`, the neck's rate times the two sections' widths (335/920). The field's
     own ratio of neck to anchor is 2.98, not 2.75, so at 09:30 the neck ran 8.35 kn where the hindcast has 7.7, and the drawn neck
     outran the record by 8 per cent. `ck` is still the day's rate before the shore raster is in and the field can be solved. */
  const A = sp.streamAt;
  if (A && isFinite(d.cn) && d.cn > 0) {
    const R = 6371000.0, xA = -(A.lon - d.lon) * Math.PI / 180 * R * Math.cos(A.lat * Math.PI / 180), zA = (A.lat - d.lat) * Math.PI / 180 * R;
    const fA = btStrmLerp(S, S.F, xA, zA);
    if (fA > 0) BT.curMs = d.cn * KN / fA;
  }
  /* ── r425: THE DAY'S SET IS THE WATER'S AT THE ANCHOR ─────────────────────────────────────────────────────────────────────────
     The record's set (cs) is the strait's axis, which is where KHOA measured (streamAt, the neck). The field turns with the banks,
     and at the Korean anchor it runs 21° off that axis, on the flood and on the ebb: 341° and 161° against 320° and 140°. Turning
     the edge's set from 280° to 360° moves the anchor's direction by 0.4° (r425 p1.out), so the turn is the basin's shape, not
     the edge's condition. Until r425 the header named the axis and every uniform reading of the day's stream (the gauge, the
     way's allowance, a hull past the field's edge) took it, while the water drawn at the anchor ran 21° to the north of it. */
  BT.curTo = Math.atan2(-btStrmLerp(S, S.Dx, 0, 0), btStrmLerp(S, S.Dz, 0, 0));
  if (U && U.uStream) {
    const T = U.uStream.value, px = T.image.data;
    for (let k = 0; k < N * N; k++) {
      px[k * 4] = Math.round(Math.min(1, S.F[k] / 4) * 255);
      px[k * 4 + 1] = Math.round((S.Dx[k] * 0.5 + 0.5) * 255); px[k * 4 + 2] = Math.round((S.Dz[k] * 0.5 + 0.5) * 255); px[k * 4 + 3] = 255;
    }
    T.needsUpdate = true;
    U.uStreamB.value.set(x0, z0, N * C, BT.curMs); U.uStreamTo.value.set(sx, sz);   // the race is drawn in the neck, along the record's set
  }
  return BT.strm;
}
function btStrmLerp(S, A, x, z) {
  const N = S.N, u = Math.min(N - 1.001, Math.max(0, (x - S.x0) / S.cell - 0.5)), v = Math.min(N - 1.001, Math.max(0, (z - S.z0) / S.cell - 0.5));
  const i = u | 0, j = v | 0, fu = u - i, fv = v - j;
  return (A[j * N + i] * (1 - fu) + A[j * N + i + 1] * fu) * (1 - fv) + (A[(j + 1) * N + i] * (1 - fu) + A[(j + 1) * N + i + 1] * fu) * fv;
}
/* r422: the stream's rate in m/s at a point in the day's local metres: the field where there is one, the day's rate where there is not */
function btStreamAt(x, z) {
  const S = BT.strm;
  if (!S) return BT.curMs;
  const u = (x - S.x0) / S.cell - 0.5, v = (z - S.z0) / S.cell - 0.5;
  if (u < 0 || v < 0 || u > S.N - 1 || v > S.N - 1) return BT.curMs;
  return BT.curMs * btStrmLerp(S, S.F, x, z);
}
/* r422: the stream's velocity [west, north] in m/s at a point: the field's rate along its direction, or the day's stream uniform */
function btStreamVel(x, z) {
  const S = BT.strm, u = btStreamAt(x, z);
  if (!S || x < S.x0 || z < S.z0 || x > S.x0 + S.N * S.cell || z > S.z0 + S.N * S.cell) return [-Math.sin(BT.curTo) * u, Math.cos(BT.curTo) * u];
  const dx = btStrmLerp(S, S.Dx, x, z), dz = btStrmLerp(S, S.Dz, x, z), m = Math.hypot(dx, dz) || 1;
  return [dx / m * u, dz / m * u];
}
/* r423: THE STREAM UNDER A HULL. Until r423 every hull, anchored or under way, rode the day's one stream, the basin's rate at the
   anchor, while the field drawn under her ran three times as fast in the neck. A ship goes with the water she is in: her drift over
   the ground, the heading she lies to at anchor, the water going by her at anchor (her wake) and what her helm allows for are all
   read from the field at her own position. Null where the day has no field, and then every caller keeps its old uniform arithmetic,
   so a battle without `streamSections` is unchanged to the bit. */
function btStreamHere(x, z) { return BT.strm ? btStreamVel(x, z) : null; }
/* r422: the fastest the day's stream runs in the field, and where */
function btStreamPeak() {
  const S = BT.strm; if (!S) return null;
  let k = -1; const M = 16;
  for (let j = M; j < S.N - M; j++) for (let i = M; i < S.N - M; i++) { const q = j * S.N + i; if (S.wet[q] && (k < 0 || S.F[q] > S.F[k])) k = q; }
  if (k < 0) return null;
  return { ms: BT.curMs * S.F[k], x: S.x0 + (k % S.N + 0.5) * S.cell, z: S.z0 + ((k / S.N | 0) + 0.5) * S.cell };
}
/* r426: the day's rate at the anchor in knots, as the header gives it: read off the field where there is one, else the record's ck */
function btKnHere(d) { return BT.strm && BT.strm.day === d ? (BT.curMs / KN).toFixed(1) : d.ck; }
/* r425: the field where the record was measured (the battle's `streamAt`): { w, x, z, to (degrees toward), kn }, or null */
function btStreamRecordAt(d) {
  const A = BT.spec && BT.spec.streamAt; if (!A || !BT.strm || !d) return null;
  const R = 6371000.0, x = -(A.lon - d.lon) * Math.PI / 180 * R * Math.cos(A.lat * Math.PI / 180), z = (A.lat - d.lat) * Math.PI / 180 * R;
  const v = btStreamVel(x, z);
  return { w: A.w, x, z, to: Math.atan2(-v[0], v[1]) * 180 / Math.PI, kn: Math.hypot(v[0], v[1]) / KN };
}
/* r420: [which stream, the sun time it began, the sun time it turns], or null where the day's stream has no record */
function btStreamOf(d) {
  const s = d && (d.stream || (d.tide && d.tide.s));
  return Array.isArray(s) && s.length === 3 ? s : null;
}
/* r460: BTSHORE btFetchM on the CPU, on the height's sign (the coast field is the GPU's alone): log2 of the open water upwind of
   (x, z) in the scene, in metres, or 20 where the day has no shelter record. SEA_VERT walks the same way from the same ground. */
function btFetchRay(lon, lat, ux, uy, cap) {
  let t = 0, wet = false;
  for (let i = 0; i < 48; i++) {
    if (btShoreElev(lon + ux * t, lat + uy * t) > 0) { if (wet) return t; } else wet = true;
    t += Math.max(30, 0.25 * t);   // BTSHORE btFetchM
    if (t > cap) return cap;
  }
  return cap;
}
/* three rays, up the wind and 30 degrees either side, weighted by cos^2 (SEA_VERT seaFetchAt), each no farther than the day's fetch */
function btFetchM(x, z) {
  const U = BT.sea.material.uniforms, FT = U.uFetchTo.value;
  if (!(FT.z > 0) || U.uHasDepth.value < 1.5 || !BT.shoreGrid) return Infinity;
  const A = U.uAnchor.value, R = 6371000, la = A.y + z / R, cl = Math.max(0.05, Math.cos(la));
  const lon = (A.x - x / (R * cl)) * 180 / Math.PI, lat = la * 180 / Math.PI;
  const mx = 1 / (111195 * Math.cos(lat * Math.PI / 180)), my = -1 / 111195, c = 0.8660254;
  const ray = (wx, wz) => btFetchRay(lon, lat, wx * mx, wz * my, FT.z);
  return (ray(FT.x, FT.y) + 0.75 * ray(FT.x * c - FT.y * 0.5, FT.y * c + FT.x * 0.5) + 0.75 * ray(FT.x * c + FT.y * 0.5, FT.y * c - FT.x * 0.5)) / 2.5;
}
/* r461: THE WALK, BAKED. The open water upwind of a point is a property of the ground and the day's wind, and r460 walked it
   again from every vertex of the sea on every frame: 2.1-2.7 ms a frame on Metal, and the frame harness's SwiftShader runs the
   vertex stage on the CPU, so a capture took twice as long. BT_FETCH_FRAG walks it once for every texel of a grid, and SEA_VERT
   reads the grid. Two grids: 'W' over the last patch the walk can see (the wide one, or the fine where there is none), about
   160 m a texel, baked once a day when the patch is in; and 'N', 24 km square round the camera at 23 m a texel, the patch's own
   resolution, baked again when the camera has gone 3 km from its middle. N's corners are snapped to its own texel pitch at the
   day's anchor, so a texel always stands on the same ground and a fresh bake draws the same water where two grids overlap. */
const BT_FETCH_NPX = 1024, BT_FETCH_NM = 12000, BT_FETCH_WPX = 1024;
function btFetchBake(k, b) {
  const R = BT.renderer, U = BT.sea.material.uniforms, n = k === 'N' ? BT_FETCH_NPX : BT_FETCH_WPX;
  if (!BT.fetchMat) {
    const hf = R.capabilities.isWebGL2 && R.extensions.has('EXT_color_buffer_float');
    BT.fetchType = hf ? THREE.HalfFloatType : THREE.UnsignedByteType;   // 8 bits hold log2 of the fetch to 0.08, 9% in metres
    BT.fetchMat = new THREE.ShaderMaterial({ vertexShader: SHADERS['BT_FETCH_VERT.vert'], fragmentShader: SHADERS['BT_FETCH_FRAG.frag'],
      defines: { BT_TIDE: 1 }, depthTest: false, depthWrite: false,
      uniforms: { uFetchTo: U.uFetchTo, uDepth: U.uDepth, uShoreB: U.uShoreB, uShoreW: U.uShoreW, uBW: U.uBW, uCoast: U.uCoast,
        uHasCoast: U.uHasCoast, uHasBeach: U.uHasBeach, uTide: U.uTide, uBakeB: { value: new THREE.Vector4() } } });
    BT.fetchQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), BT.fetchMat); BT.fetchQuad.frustumCulled = false;
    BT.fetchScene = new THREE.Scene(); BT.fetchScene.add(BT.fetchQuad);
    BT.fetchCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  const key = 'fetchRT' + k;
  if (!BT[key]) BT[key] = new THREE.WebGLRenderTarget(n, n, { type: BT.fetchType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false });
  const t0 = performance.now();
  BT.fetchMat.uniforms.uBakeB.value.set(b.lon0, b.lat0, b.lon1, b.lat1);
  const prev = R.getRenderTarget(), ac = R.autoClear;
  R.autoClear = true; R.setRenderTarget(BT[key]); R.render(BT.fetchScene, BT.fetchCam); R.setRenderTarget(prev); R.autoClear = ac;
  U['uFetch' + k].value = BT[key].texture; U['uFetch' + k + 'B'].value.set(b.lon0, b.lat0, b.lon1, b.lat1);
  (BT.fetchLog || (BT.fetchLog = [])).push([k, +(performance.now() - t0).toFixed(1)]);
}
/* the camera's grid: baked when the camera stands 3 km from its middle, or the day's walk is new (BT.fetchNC null) */
function btFetchNear() {
  const U = BT.sea.material.uniforms, A = U.uAnchor.value, R = 6371000, D = 180 / Math.PI;
  const la = A.y + BT.cam.position.z / R, lon = (A.x - BT.cam.position.x / (R * Math.max(0.05, Math.cos(la)))) * D, lat = la * D;
  const C = BT.fetchNC, hy = BT_FETCH_NM / 111195, hx = BT_FETCH_NM / (111195 * Math.cos(A.y));
  if (C && Math.abs(lat - C[1]) * 111195 < 3000 && Math.abs(lon - C[0]) * 111195 * Math.cos(A.y) < 3000) return;
  const py = 2 * hy / BT_FETCH_NPX, px = 2 * hx / BT_FETCH_NPX, cy = Math.round(lat / py) * py, cx = Math.round(lon / px) * px;
  BT.fetchNC = [cx, cy];
  btFetchBake('N', { lon0: cx - hx, lat0: cy - hy, lon1: cx + hx, lat1: cy + hy });
}
/* r460: the sea a hull at (x, z) rides: the day's, as the water there carries it. o caches the walk until she has moved 25 m. */
function btSeaHere(o, x, z) {
  const FT = BT.sea.material.uniforms.uFetchTo.value;
  if (!BT.fetchAmp || !(FT.w > 0)) return BT.waves;
  if (o._fSeq !== BT.fetchSeq || Math.hypot(x - o._fx, z - o._fz) > 25) {
    o._fSeq = BT.fetchSeq; o._fx = x; o._fz = z;
    const lf = Math.log2(Math.max(Math.min(btFetchM(x, z) * FT.z / FT.w, FT.z), 1));   // SEA_VERT seaFetchAt
    o._fT = SHIPS_SEA.fetchTable(BT.waves, BT.fetchAmp, lf, FT.z);
  }
  return o._fT;
}
function btShoreElev(lonDeg, latDeg) {
  const B = BT.shoreB;
  if (!B || !BT.shoreGrid) return -30;
  const e = BT.wideGrid ? btGridAt(BT.wideGrid, BT.wideW, BT.wideH, BT.wideB, lonDeg, latDeg) : null;
  let f = btGridAt(BT.shoreGrid, BT.shoreW, BT.shoreH, B, lonDeg, latDeg);
  if (f !== null && BT.tide && BT.tideGrid) f -= BT.tide * btGridAt(BT.tideGrid, BT.shoreW, BT.shoreH, B, lonDeg, latDeg);   // r413
  if (f === null) return e === null ? -30 : e;
  if (!BT.wideGrid) return f;
  const m = Math.min(Math.min(lonDeg - B.lon0, B.lon1 - lonDeg) * 111195 * Math.cos(latDeg * Math.PI / 180),
                     Math.min(latDeg - B.lat0, B.lat1 - latDeg) * 111195);
  const t = Math.min(1, Math.max(0, m / 1500)), s = t * t * (3 - 2 * t);
  return (e === null ? -30 : e) + (f - (e === null ? -30 : e)) * s;
}

/* ── the shore's dress is DATA, not code ────────────────────────────────────────────────
   A shore block names its ground cover with `veg`, and each name here is a complete palette
   for BT_LAND_FRAG. r84 shipped the Gravelines DEM wearing the Attic set — phrygana scrub
   and limestone on Flemish chalk, dune and polder — because the palette lived in the shader
   as constants. An unknown or missing name warns here and CONVICTS in the audit; the render
   falls back to phrygana and says so, rather than drawing nothing. */
/* r457: beachM is the width of beach drawn above OSM's coastline (mean high water) inside a cut patch, in metres (BT_LAND_FRAG,
   btCoastM). These are DRAWN widths, one per coast, read off the descriptions below and not measured: 25 m on the Flemish
   coast, whose dune belt the height band already draws (at 80 m the band ran sand into the polders behind it in cell steps,
   r457 wit/action-gravelines-ab.png), 50 m for Pevensey's shingle, 30 m on the Dorset coast (at 110 m, for Chesil Beach's 150-200 m,
   the Isle of Portland wore a pale rim round its limestone, which has almost no beach: r457 wit/action-portland-ab.png; past
   30 m Chesil keeps the height band), 30 m for the Messina beaches, 10-20 m for the coves and rocky shores. A cliff's face and ground 4-10 m
   above the band's height end the beach sooner.
   r458: every cut patch now carries OpenStreetMap's mapped beach and shingle areas in its coast field (coast.beach), and the
   Action lays sand where they are (btBeachM), so beachM is now used only by a patch with no such record. None has one now.
   footSand: the cliffs OSM maps on this coast are dune scarps, so the ground at their foot is sand, not the face's rock. */
const BT_MUD = [0.49, 0.47, 0.39];   // r466: dry mud, display gamma: Munsell 5Y 5/2, olive grey (uMudC)
/* r468: a saltmarsh's sward in late summer, display gamma (BT_LAND_FRAG uMarshC). Sea purslane is silver-grey, cordgrass and
   glasswort yellow-green, and from the air a north-west European marsh in July and August reads as a grey olive, paler and greyer
   than the pasture beside it. A stated DEFAULT for every marsh, not a measurement of any; the creeks are BT_MUD wetted (uCreekC). */
const BT_MARSH = [0.35, 0.37, 0.27];
const SHORE_PALS = {
  /* dry limestone Greece, late September: phrygana scrub, grey-buff rock going bare above
     ~220 m (upper Aigaleo), a narrow pale-rock waterline */
  phrygana: { vegLo: [0.335, 0.330, 0.230], vegHi: [0.420, 0.385, 0.270],
              rock: [0.520, 0.480, 0.415], shoreC: [0.560, 0.520, 0.450],
              rockS: [0.10, 0.38], bare: [220, 420, 0.4], shoreHi: 4.0, beachM: 12 },
  /* the Flemish coast in August: green polder pasture, chalk where the ground cliffs (Cap
     Blanc-Nez), a wide dune-sand waterline — the dune belt runs to ~10 m — and no bare-summit
     band on a coast whose highest point grazes 150 m */
  polder:   { vegLo: [0.238, 0.318, 0.186], vegHi: [0.330, 0.402, 0.226],
              rock: [0.760, 0.755, 0.700], shoreC: [0.695, 0.655, 0.545],
              rockS: [0.18, 0.45], bare: [1e5, 2e5, 0.0], shoreHi: 9.0, beachM: 25, footSand: true },
  /* the south-west Korean coast in late October: pine over autumn scrub on granite hills
     wooded to their crests (Jindo's massif tops 480 m — no bare-summit band), grey rock
     where the ground steepens, and the great tidal flats as a wide mud waterline. strand 'mud' (r471): the tide lays that
     waterline in still water, so it is not held to the ground the sea's waves reach (BT_LAND_FRAG uReach) */
  mudflat:  { vegLo: [0.242, 0.286, 0.178], vegHi: [0.372, 0.352, 0.226],
              rock: [0.560, 0.545, 0.500], shoreC: [0.470, 0.430, 0.360],
              rockS: [0.14, 0.42], bare: [1e5, 2e5, 0.0], shoreHi: 5.0, beachM: 10, strand: 'mud' },
  /* r450: the south Cornish coast at the end of July: small hedged fields and rough grazing to the cliff tops, dark slate and
     killas where the ground steepens (the cliffs from the Dodman to Rame Head are grey-brown, not chalk), and a narrow waterline
     of shingle and coves. The ground tops 360 m at Hensbarrow, moorland grazed to the summit, so no bare band. */
  cornish:  { vegLo: [0.226, 0.300, 0.172], vegHi: [0.310, 0.350, 0.205],
              rock: [0.430, 0.410, 0.370], shoreC: [0.560, 0.520, 0.440],
              rockS: [0.16, 0.44], bare: [1e5, 2e5, 0.0], shoreHi: 3.0, beachM: 15 },
  /* r452: south Devon from Start Point to Sidmouth, 1 August. The cliffs from Torbay north to Sidmouth are the red Permian and
     Triassic sandstones and breccias, and the ploughland on them is red; Start Point and the coast to Dartmouth are grey-green
     schist and slate, which this one palette also draws red-brown. Hedged pasture and ploughland to the cliff tops, the eastern
     fringe of Dartmoor (to 460 m) grazed moor with no bare band, and a narrow red-brown beach and shingle waterline. */
  devon:    { vegLo: [0.236, 0.300, 0.170], vegHi: [0.330, 0.345, 0.205],
              rock: [0.560, 0.360, 0.290], shoreC: [0.600, 0.450, 0.360],
              rockS: [0.16, 0.44], bare: [1e5, 2e5, 0.0], shoreHi: 3.0, beachM: 20 },
  /* r452: Dorset round Portland, 2 August. The Isle of Portland and the cliffs east to St Alban's Head are pale Portland and
     Purbeck limestone, with chalk at White Nothe and Lulworth; downland pasture on the hills, no bare band (the ground tops
     about 270 m). The waterline is Chesil Beach's pale brown shingle, which stands up to about 13 m at Portland, so the shore
     colour reaches higher than on the Cornish coves. */
  dorset:   { vegLo: [0.250, 0.318, 0.180], vegHi: [0.345, 0.372, 0.218],
              rock: [0.720, 0.700, 0.640], shoreC: [0.640, 0.600, 0.505],
              rockS: [0.16, 0.44], bare: [1e5, 2e5, 0.0], shoreHi: 6.0, beachM: 30 },
  /* r453: Sussex from Seaford to Fairlight, 5 August. The cliffs from Seaford Head through the Seven Sisters to Beachy Head are
     chalk, whiter than Portland's limestone; the South Downs above them are sheep down and, in August, stubble, paler and drier
     than the Dorset pasture. Pevensey Levels behind the bay are grazing marsh at a metre or two. East of Hastings the cliffs are
     brown Wealden sandstone, which this palette draws as chalk (stated). Shingle at the waterline, as at Pevensey Bay. The
     shingle band stops at 1.6 m: Pevensey Levels lie at 2-3 m (the raster), and at shoreHi 4 the r453 witness drew all of that
     grazing marsh as beach (build/staging/r453/cap2/w-lev.png). */
  sussex:   { vegLo: [0.300, 0.330, 0.200], vegHi: [0.370, 0.380, 0.235],
              rock: [0.820, 0.810, 0.760], shoreC: [0.600, 0.565, 0.480],
              rockS: [0.16, 0.44], bare: [1e5, 2e5, 0.0], shoreHi: 1.6, beachM: 50 },
  /* r453: the Strait of Messina in mid-September, 1571. Both shores are crystalline rock (gneiss, schist, granite of the
     Peloritani and Aspromonte), greyer than the limestone of the Greek patches. Dry maquis, olive and vine on the lower slopes,
     chestnut and oak higher; no bare summit band: the fine patch tops at 1,240 m and the ground there was wooded. Grey-buff sand
     and gravel at the waterline, as on the beaches either side of the strait. */
  calabria: { vegLo: [0.300, 0.305, 0.200], vegHi: [0.250, 0.290, 0.175],
              rock: [0.500, 0.470, 0.420], shoreC: [0.580, 0.530, 0.450],
              rockS: [0.12, 0.40], bare: [1e5, 2e5, 0.0], shoreHi: 3.0, beachM: 30 },
  /* r453: Corfu and the Epirus shore opposite it, late September. Corfu is greener than the Aegean: olive groves and cypress on
     the lower ground, pale
     limestone where the ground is steep, and bare grey limestone on Pantokrator above about 450 m and on the Epirus ranges. A
     narrow pale-rock waterline. */
  corfu:    { vegLo: [0.255, 0.290, 0.190], vegHi: [0.330, 0.350, 0.230],
              rock: [0.660, 0.630, 0.560], shoreC: [0.620, 0.580, 0.490],
              rockS: [0.12, 0.40], bare: [450, 800, 0.45], shoreHi: 3.0, beachM: 12 },
};

/* r396: GROUND BELOW SEA LEVEL IS NOT SEA UNLESS THE SEA REACHES IT. The elevation says nothing of water: the polders behind
   Dunkirk lie under sea level and are dry, and were drawn as lakes of open sea with a swell on them. The sea is what is joined to
   the patch's edge or to a fleet's own station by cells at or under 0; the rest is raised to 0.3 m, in the grid the ships ground
   on and in the pixels the shaders read. Returns how many cells it raised. */
function closeBasins(G, W, H, battle, sh, px) {
  const seen = new Uint8Array(G.length), q = [];
  const put = i => { if (!seen[i] && G[i] <= 0) { seen[i] = 1; q.push(i); } };
  for (let x = 0; x < W; x++) { put(x); put((H - 1) * W + x); }
  for (let y = 0; y < H; y++) { put(y * W); put(y * W + W - 1); }
  for (const d of battle.campaign || []) for (const [lo, la] of [[d.lon, d.lat], [d.elon, d.elat]]) {
    const x = Math.floor((lo - sh.lon0) / (sh.lon1 - sh.lon0) * W), y = Math.floor((sh.lat1 - la) / (sh.lat1 - sh.lat0) * H);
    if (x >= 0 && x < W && y >= 0 && y < H) put(y * W + x);
  }
  while (q.length) { const i = q.pop(), x = i % W;
    if (x > 0) put(i - 1); if (x < W - 1) put(i + 1); if (i >= W) put(i - W); if (i < G.length - W) put(i + W); }
  const v = Math.round((0.3 + 11000) / 20000 * 65535); let n = 0;
  for (let i = 0; i < G.length; i++) if (G[i] <= 0 && !seen[i]) { G[i] = 0.3; px[i * 4] = v >> 8; px[i * 4 + 1] = v & 255; n++; }
  return n;
}

/* ── the shore: a battle that carries a DEM patch gets its coast staged around the fleets ──
   Loaded once per battle through the app's own tile discipline (createImageBitmap with
   colorSpaceConversion 'none' — these PNGs are DATA, and a colour-managed browser quietly
   corrupting the high byte of an elevation is the class of bug you never find by looking).
   One decode feeds both consumers: the canvas becomes the GPU texture the shader displaces,
   and the same pixels become the CPU grid the grounding rule and the audit sample — the two
   cannot disagree about where the coast is. */
/* r450: A BATTLE MAY CARRY MORE THAN ONE SHORE. `shore` is the battle's own patch and `shores` lists others of the same shape; a day
   is drawn on the first of them whose fine patch holds its anchor, else on `shore`. Until r450 a battle had one patch, so a day away
   from it was drawn on open sea: the Armada off Fowey on 30 July stood 5.3 km off Cornwall, 290 km west of the Gravelines patch,
   and the Action drew no land. */
function btShoreOf(battle, d) {
  const L = [battle.shore].concat(battle.shores || []).filter(Boolean);
  return (d && isFinite(d.lon) && L.find(s => d.lon > s.lon0 && d.lon < s.lon1 && d.lat > s.lat0 && d.lat < s.lat1)) || battle.shore || null;
}
/* fetch and decode one patch (fine and wide) once per battle; btShoreUse applies a decoded patch at once, so a day change that
   moves to another patch places its ships on that patch's ground in the same call (the audit's day loop places synchronously) */
function btShoreDecode(battle, sh) {
  if (BT.shoreCacheFor !== battle.id) { BT.shoreCacheFor = battle.id; BT.shoreCache = new Map(); }
  if (BT.shoreCache.has(sh)) return BT.shoreCache.get(sh).p;
  const E = {}, dec = b => createImageBitmap(b, { colorSpaceConversion: 'none' });
  E.p = Promise.all([window.fetchRetry(sh.src, 'blob').then(dec), sh.wide ? window.fetchRetry(sh.wide.src, 'blob').then(dec) : null,
                     sh.coast ? window.fetchRetry(sh.coast.src, 'blob').then(dec) : null,
                     sh.marsh && sh.marsh.src ? window.fetchRetry(sh.marsh.src, 'blob').then(dec) : null,
                     sh.flatEdge && sh.flatEdge.src ? window.fetchRetry(sh.flatEdge.src, 'blob').then(dec) : null])
    .then(([img, imgW, imgC, imgM, imgF]) => {
      /* r407: the wide patch, decoded and basin-closed as the fine one is below */
      let cvW = null;
      if (imgW) {
        cvW = document.createElement('canvas'); cvW.width = imgW.width; cvW.height = imgW.height;
        const cw = cvW.getContext('2d', { willReadFrequently: true }); cw.drawImage(imgW, 0, 0);
        const iw = cw.getImageData(0, 0, cvW.width, cvW.height), pw = iw.data, GW = new Float32Array(cvW.width * cvW.height);
        for (let i = 0; i < GW.length; i++) GW[i] = (pw[i * 4] * 256 + pw[i * 4 + 1]) / 65535 * 20000 - 11000;
        if (closeBasins(GW, cvW.width, cvW.height, battle, sh.wide, pw)) cw.putImageData(iw, 0, 0);
        E.GW = GW; E.WW = cvW.width; E.WH = cvW.height;
      }
      const cv = document.createElement('canvas');
      cv.width = img.width; cv.height = img.height;
      const cx = cv.getContext('2d', { willReadFrequently: true });
      cx.drawImage(img, 0, 0);
      const im = cx.getImageData(0, 0, cv.width, cv.height), px = im.data;
      const G = new Float32Array(cv.width * cv.height);
      /* ⚠ px holds BYTES, 0-255. The shader's decode `(t.r * 65280 + t.g * 255) / 65535`
         is written for GLSL's NORMALIZED channels (t.r = R/255, so t.r * 65280 = R * 256);
         copied here verbatim it read 255x too large — every point on Earth was +2.8
         million metres of land, the grounding rule could never find water to pull a ship
         back to, and the live helm refused every step. The byte form of the same decode: */
      for (let i = 0; i < G.length; i++)
        G[i] = (px[i * 4] * 256 + px[i * 4 + 1]) / 65535 * 20000 - 11000;
      /* r413: B marks the intertidal ground, where btShoreElev takes the day's tide off as BTSHORE does */
      const TG = new Float32Array(G.length);
      for (let i = 0; i < G.length; i++) TG[i] = px[i * 4 + 2] / 255;
      const G0 = imgC ? G.slice() : null;
      if (closeBasins(G, cv.width, cv.height, battle, sh, px)) cx.putImageData(im, 0, 0);
      /* r456: the coast field (Research/coast-field.py), signed by the patch's land as shipped. A basin closeBasins raised is land
         now, so its cells' sign is turned over: 128 + d becomes 128 - d, the same distance on the land side. */
      if (imgC && imgC.width === cv.width && imgC.height === cv.height) {
        const cc = document.createElement('canvas'); cc.width = imgC.width; cc.height = imgC.height;
        const ccx = cc.getContext('2d', { willReadFrequently: true }); ccx.drawImage(imgC, 0, 0);
        const ic = ccx.getImageData(0, 0, cc.width, cc.height), pc = ic.data;
        let flipped = 0;
        /* r457: and it is no coast, so it reads as far from the line as the field holds (127 m): the beach (BT_LAND_FRAG btCoastM)
           is laid out from the sea's line, and a raised basin's own rim read as a beach in the polders. */
        for (let i = 0; i < G.length; i++) if (G0[i] <= 0 && G[i] > 0 && pc[i * 4] < 128) { pc[i * 4] = 255; flipped++; }
        if (flipped) ccx.putImageData(ic, 0, 0);
        E.cvC = cc; E.coastFlipped = flipped;
      } else if (imgC) console.warn('coast field ' + sh.coast.src + ' is not the size of its patch; the height\'s sign draws the coast');
      /* r468: the saltmarsh field (Research/marsh-field.py), one byte a cell, drawn as it is shipped */
      if (imgM && imgM.width === cv.width && imgM.height === cv.height) {
        const cm = document.createElement('canvas'); cm.width = imgM.width; cm.height = imgM.height;
        cm.getContext('2d', { willReadFrequently: true }).drawImage(imgM, 0, 0);
        E.cvM = cm;
      } else if (imgM) console.warn('marsh field ' + sh.marsh.src + ' is not the size of its patch; no marsh is drawn');
      /* r480: the flat's landward edge (Research/coast-field.py --flats-field), drawn as it is shipped */
      if (imgF && imgF.width === cv.width && imgF.height === cv.height) {
        const cf = document.createElement('canvas'); cf.width = imgF.width; cf.height = imgF.height;
        const cfx = cf.getContext('2d', { willReadFrequently: true }); cfx.drawImage(imgF, 0, 0);
        /* r481: the B byte is the bed beyond the flat (coast-field.py --bed); ?bd=0 clears it, for the A/B */
        if (/[?&]bd=0\b/.test(location.search)) {
          const id = cfx.getImageData(0, 0, cf.width, cf.height); for (let i = 2; i < id.data.length; i += 4) id.data[i] = 0; cfx.putImageData(id, 0, 0);
        }
        E.cvF = cf;
      } else if (imgF) console.warn('flats field ' + sh.flatEdge.src + ' is not the size of its patch; the flat is laid by its cells');
      E.G = G; E.TG = TG; E.W = cv.width; E.H = cv.height; E.cv = cv; E.cvW = cvW; E.ok = true;
      return E;
    });
  BT.shoreCache.set(sh, E);
  return E.p;
}
/* r454: THE LAND'S MESH IS SPACED BY ITS DISTANCE FROM THE CAMERA. Until this round it was radialDisc's log rings, 3.8 per cent of
   their range apart, fixed at the day's anchor. Beachy Head stands 6.5 km from 5 August's anchor, where those rings are 245 m apart
   radially and 142 m round, so its 160 m chalk face (from -8 m to 130 m in two 30 m cells of the raster) was drawn as one slope
   across a 245 m cell, seen from anywhere. Every cliff more than a few kilometres from the anchor had the same fault. The disc now
   rides with the camera, as the sea's does, and its rings stand max(cmin, k r) apart: 15 m (half the raster's cell) out to
   1.2 km, 1.25 per cent of the range beyond, with 504 spokes (1.25 per cent round). A cliff 2.5 km from the camera now falls
   across 31 m cells. The vertex stage samples the raster at the vertex's WORLD position, so sliding the mesh moves no ground;
   what slides is where the samples fall, as it does for the sea's crests. The Earth's drop is built in from the disc's middle,
   which is now the camera, the same middle the sea's drop is measured from. The disc reaches 60 km so that it covers 42 km
   round the day's anchor from wherever the camera stands (6 km off it, 14.9 km on 30 July). Until r473 BT_LAND_FRAG discarded
   ground past 42 km from the anchor, the reach every wide patch is audited to hold; it now draws the ground as far as the wide
   patch's data reaches, and past that the raster reads -30 m and the ground drops out as water (?lr=0 restores the cut). */
function shoreDisc(cmin, k, r1, seg, curveR) {
  const rs = [];
  for (let r = cmin; r < r1; r += Math.max(cmin, k * r)) rs.push(r);
  rs.push(r1);
  const pos = [0, 0, 0], idx = [];
  for (const r of rs) {
    const drop = Math.sqrt(Math.max(0, curveR * curveR - r * r)) - curveR;
    for (let j = 0; j < seg; j++) { const a = j / seg * Math.PI * 2; pos.push(Math.cos(a) * r, Math.sin(a) * r, drop); }
  }
  for (let j = 0; j < seg; j++) idx.push(0, 1 + j, 1 + (j + 1) % seg);
  for (let i = 0; i < rs.length - 1; i++) {
    const a0 = 1 + i * seg, b0 = 1 + (i + 1) * seg;
    for (let j = 0; j < seg; j++) { const jn = (j + 1) % seg; idx.push(a0 + j, b0 + j, b0 + jn, a0 + j, b0 + jn, a0 + jn); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  g.userData.rings = rs.length;
  return g;
}
function btShoreUse(battle, sh) {
  const E = BT.shoreCache && BT.shoreCacheFor === battle.id && BT.shoreCache.get(sh);
  if (!E || !E.ok) return false;
  const { G, TG, cv, cvW } = E;
  BT.shoreSpec = sh;
  BT.shoreGrid = G; BT.tideGrid = TG; BT.shoreW = E.W; BT.shoreH = E.H;
  BT.shoreB = { lon0: sh.lon0, lat0: sh.lat0, lon1: sh.lon1, lat1: sh.lat1 };
  BT.wideGrid = E.GW || null; BT.wideW = E.WW || 0; BT.wideH = E.WH || 0;
  BT.wideB = sh.wide && E.GW ? { lon0: sh.wide.lon0, lat0: sh.wide.lat0, lon1: sh.wide.lon1, lat1: sh.wide.lat1 } : null;
  BT.strm = null;                                    // a stream field solved on another patch's water
  /* the GPU half needs the Action's scene; the audit drives this loader headless
     (ship view, no scene) to make the shore witnesses testify on every run, and it
     only needs the grid above. btOpen loads again with the scene up. One texture a
     patch, made the first time the patch is drawn. */
  if (!BT.scene) return;
  if (!BT.land) {
    BT.landOld = /[?&]lm=0\b/.test(location.search);                    // r454: the A/B; the r396 disc, fixed at the day's anchor
    BT.land = new THREE.Mesh(BT.landOld ? radialDisc(6, 42000, 240, 288, 6371000.0) : shoreDisc(15, 0.0125, 60000, 504, 6371000.0),
      new THREE.ShaderMaterial({
        vertexShader: SHADERS['BT_LAND_VERT.vert'], fragmentShader: SHADERS['BT_LAND_FRAG.frag'], defines: { BT_TIDE: 1 },
        uniforms: {
          uTide: { value: BT.tide || 0 },
          uShore: { value: null }, uB: { value: new THREE.Vector4() },
          uDay: { value: new THREE.Vector2() },
          uSun: { value: BT.sunDir },
          uCam: { value: new THREE.Vector3() },
          
          uVegLo: { value: new THREE.Vector3() }, uVegHi: { value: new THREE.Vector3() },
          uRock: { value: new THREE.Vector3() }, uShoreC: { value: new THREE.Vector3() }, uFootC: { value: new THREE.Vector3() },
          uRockS: { value: new THREE.Vector2() }, uBare: { value: new THREE.Vector3() },
          uShoreHi: { value: 4.0 }, uBeachM: { value: 20.0 }, uJoinBank: { value: /[?&]jb=0\b/.test(location.search) ? 0 : 1 }, uReach: { value: /[?&]bw=0\b/.test(location.search) ? 0 : 1 }, uLandR: { value: /[?&]lr=0\b/.test(location.search) ? 42000 : 0 }, uLandTx: { value: new THREE.Vector2() },   // r467: BT_LAND_FRAG, a lagoon's bank is no beach
          uShoreW: { value: null }, uBW: { value: new THREE.Vector4() },   // r407: BTSHORE's wide patch
          uCoast: { value: null }, uHasCoast: { value: 0 }, uHasBeach: { value: 0 },                // r456: BTSHORE's coast field
          uMarsh: { value: null }, uHasMarsh: { value: 0 }, uMarshC: { value: new THREE.Vector3() }, uCreekC: { value: new THREE.Vector3() },   // r468: the saltmarsh field
          uFlatF: { value: null }, uHasFlatF: { value: 0 },   // r480: the flat's landward edge
        },
      }));
    BT.land.rotation.x = -Math.PI / 2;
    BT.land.frustumCulled = false;
    BT.scene.add(BT.land);
  }
  const tex = E.tex || (E.tex = new THREE.CanvasTexture(cv));
  tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.generateMipmaps = false;
  tex.colorSpace = THREE.NoColorSpace;
  /* ⚠ CanvasTexture defaults to flipY TRUE, and the shader maps latitude to rows itself.
     With the default, the DRAWN coast is the north-south mirror of the DATA coast — the
     grounding rule and the audit's probes read the true world while the render shows its
     reflection, ships pulled to real water standing on drawn land. The CPU and the GPU
     must read the same rows. */
  tex.flipY = false;
  const U = BT.land.material.uniforms;
  U.uShore.value = tex;
  U.uB.value.set(sh.lon0, sh.lat0, sh.lon1, sh.lat1);
  U.uDay.value.set(BT.dayLonR, BT.dayLatR);
  const US = BT.sea.material.uniforms;
  US.uDepth.value = tex; US.uShoreB.value.copy(U.uB.value); US.uAnchor.value.copy(U.uDay.value); US.uHasDepth.value = 2;
  /* r462: the fine patch's cells, for the bed under shallow water; ?bed=0 draws the water without it, for the A/B */
  US.uShoreTx.value.set(/[?&]bed=0\b/.test(location.search) ? 0 : cv.width, cv.height);
  U.uLandTx.value.set(cv.width, cv.height);   // r467: btJoinedAt reads the fine patch at cell centres
  /* r456: the coast field, if the patch has one; ?cf=0 draws the coast by the height's sign, for the A/B */
  if (E.cvC && !/[?&]cf=0\b/.test(location.search)) {
    const tc = E.texC || (E.texC = new THREE.CanvasTexture(E.cvC));
    tc.minFilter = tc.magFilter = THREE.LinearFilter; tc.wrapS = tc.wrapT = THREE.ClampToEdgeWrapping;
    tc.generateMipmaps = false; tc.colorSpace = THREE.NoColorSpace; tc.flipY = false;   // the same rows as uShore
    U.uCoast.value = US.uCoast.value = tc; U.uHasCoast.value = US.uHasCoast.value = 1;
    /* r458: G holds OSM's mapped beaches where the record says so (coast.beach); ?bf=0 lays r457's drawn width, for the A/B */
    U.uHasBeach.value = US.uHasBeach.value = sh.coast.beach && !/[?&]bf=0\b/.test(location.search) ? 1 : 0;
  } else { U.uHasCoast.value = US.uHasCoast.value = 0; U.uHasBeach.value = US.uHasBeach.value = 0; }
  /* r468: the saltmarsh OSM maps, where the patch carries it (shore.marsh.src) and the coast field holds; ?sm=0 draws none, for the A/B */
  if (E.cvM && E.cvC && !/[?&]sm=0\b/.test(location.search)) {
    const tm = E.texM || (E.texM = new THREE.CanvasTexture(E.cvM));
    tm.minFilter = tm.magFilter = THREE.LinearFilter; tm.wrapS = tm.wrapT = THREE.ClampToEdgeWrapping;
    tm.generateMipmaps = false; tm.colorSpace = THREE.NoColorSpace; tm.flipY = false;   // the same rows as uShore
    U.uMarsh.value = tm; U.uHasMarsh.value = 1;
  } else { U.uMarsh.value = null; U.uHasMarsh.value = 0; }
  /* r480: the flat's landward edge, where the patch carries it (shore.flatEdge) and the coast field holds; ?fe=0 lays the flat by its
     cells, for the A/B */
  if (E.cvF && E.cvC && !/[?&]fe=0\b/.test(location.search)) {
    const tf = E.texF || (E.texF = new THREE.CanvasTexture(E.cvF));
    tf.minFilter = tf.magFilter = THREE.LinearFilter; tf.wrapS = tf.wrapT = THREE.ClampToEdgeWrapping;
    tf.generateMipmaps = false; tf.colorSpace = THREE.NoColorSpace; tf.flipY = false;   // the same rows as uShore
    U.uFlatF.value = US.uFlatF.value = tf; U.uHasFlatF.value = US.uHasFlatF.value = 1;
  } else { U.uFlatF.value = US.uFlatF.value = null; U.uHasFlatF.value = US.uHasFlatF.value = 0; }
  U.uMarshC.value.fromArray(BT_MARSH); U.uCreekC.value.fromArray(BT_MUD.map(c => c * Math.pow(0.3, 1 / 2.2)));   // wet mud at the creek's floor, under a film of water
  if (cvW) {
    const tw = E.texW || (E.texW = new THREE.CanvasTexture(cvW));
    tw.minFilter = tw.magFilter = THREE.LinearFilter; tw.wrapS = tw.wrapT = THREE.ClampToEdgeWrapping;
    tw.generateMipmaps = false; tw.colorSpace = THREE.NoColorSpace; tw.flipY = false;   // the same rows as the CPU grid
    U.uShoreW.value = US.uShoreW.value = tw;
    U.uBW.value.set(sh.wide.lon0, sh.wide.lat0, sh.wide.lon1, sh.wide.lat1); US.uBW.value.copy(U.uBW.value);
  } else { U.uBW.value.set(0, 0, 0, 0); US.uBW.value.set(0, 0, 0, 0); }
  if (!SHORE_PALS[sh.veg])
    console.warn('shore veg "' + sh.veg + '" names no palette — wearing phrygana as a LABELLED fallback');
  const pal = SHORE_PALS[sh.veg] || SHORE_PALS.phrygana;
  U.uVegLo.value.fromArray(pal.vegLo); U.uVegHi.value.fromArray(pal.vegHi);
  U.uRock.value.fromArray(pal.rock);   U.uShoreC.value.fromArray(pal.shoreC);
  /* r462: the bed under the water is the shore's sediment, wet. A grain under water sends back about half what it does dry: the
     water in and over it lowers the index step at its surface, so less is scattered out (Lekner and Dorf 1988, "Why some things
     are darker when wet"). One colour for a coast's whole bed, sand and mud alike: the patches record no sediment. The palette is
     in display gamma (BT_LAND_FRAG takes it to linear before it lights it, since r465) and the sea is linear, so the albedo is taken to linear first. */
  US.uBedC.value.fromArray(pal.shoreC.map(c => 0.5 * Math.pow(c, 2.2)));
  /* r466: the joined water's bed (SEA_FRAG btCellBed), as the patch's record names it (shore.bed.sediment.joined). Estuarine and
     lagoon mud is fine silt and clay with organic matter in it, and sediment cores log it olive grey, Munsell 5Y 4/2 to 5Y 5/2
     dry: about a fifth of the light back in the visible, against a quarter to a third for the dry sand of shoreC, and greener
     and less yellow than sand. BT_MUD is 5Y 5/2 in display gamma, wetted here as the sand is. A stated DEFAULT for every coast's
     mud and not a measurement of any. A record that names no mud gives the joined water the shore's sand, as before r466. */
  const sed = sh.bed && sh.bed.sediment;
  US.uMudC.value.fromArray((sed && sed.joined === 'mud' && !/[?&]mud=0\b/.test(location.search) ? BT_MUD : pal.shoreC).map(c => 0.5 * Math.pow(c, 2.2)));
  /* r458: what lies at the foot of a mapped cliff where no beach is mapped: the face's rock, or on a dune coast (footSand), sand */
  U.uFootC.value.fromArray(pal.footSand ? pal.shoreC : pal.rock);
  U.uRockS.value.fromArray(pal.rockS); U.uBare.value.fromArray(pal.bare);
  U.uShoreHi.value = pal.shoreHi; U.uBeachM.value = pal.beachM;
  /* r471: a waterline of mud is laid by the tide in still water, not built by waves, so the reach test (BT_LAND_FRAG) is off
     for it; ?bw=0 turns it off on every coast */
  U.uReach.value = (/[?&]bw=0\b/.test(location.search) || pal.strand === 'mud') ? 0 : 1;
  BT.land.visible = true;
  return true;
}
function btShoreLoad(battle, shp) {
  const sh = shp === undefined ? battle.shore : shp;
  BT.shoreReady = false; BT.shoreGrid = null; BT.shoreFor = battle.id; BT.shoreSpec = sh;
  if (BT.land) BT.land.visible = false;
  if (BT.sea) BT.sea.material.uniforms.uHasDepth.value = 0;
  if (!sh) { BT.shoreReady = true; return; }
  BT.wideGrid = null;
  const all = [battle.shore].concat(battle.shores || []).filter(Boolean);
  if (!all.includes(sh)) all.push(sh);
  Promise.all(all.map(s => btShoreDecode(battle, s)))
    .then(() => {
      if (BT.shoreFor !== battle.id || BT.shoreSpec !== sh) return;         // a different battle or day opened meanwhile
      btShoreUse(battle, sh);
      if (!BT.scene) { BT.shoreReady = true; return; }
      if (BT.curDay) { btStreamField(BT.curDay); if (BT.chip) BT.chip(); btGaugeWay(BT.curDay); }   // r422: the field needs the raster; r426: and sets the rate the gauge and the way read
      BT.shoreReady = true;
      /* re-place onto grounded-checked stations: a snap under ?frozen so the capture is the
         constrained picture; a re-target live, so ships sail clear rather than teleport.
         ⚠ FROZEN is a script-scope const in app.js — a bare global binding, NOT a window
         property, so `window.FROZEN` is silently undefined here. */
      btPlace(typeof FROZEN !== 'undefined' && FROZEN);
    })
    .catch(e => { console.warn('shore failed to load:', e); BT.shoreReady = true; });
}

/* jump to a campaign day and SNAP the fleets onto that day's stations — the hash's
   `&day=` uses this, because a frozen capture of ships mid-passage between two days'
   stations is a picture of nothing the record says */
function btGoDay(n) {
  const C = BT.spec && BT.spec.campaign;
  if (!C) return;
  btSetPlaying(false);
  BT.day = Math.max(0, Math.min(C.length - 1, n | 0));
  const sl = document.getElementById('btDay');
  if (sl) sl.value = BT.day;
  btSetDay();
  btPlace(true);
}

/* one writer for the play state, so the button text can never disagree with the clock.
   Every EXPLICIT day choice — the slider, the `&day=` hash — routes through
   btSetPlaying(false): autoplay is the default show for an unaddressed open, but a named
   day is an address, and the slideshow must not wrap it back to 0 nine seconds later. */
function btSetPlaying(on) {
  BT.playing = on;
  BT.dayT = 0;
  const b = document.getElementById('btPlay');
  if (b) b.textContent = on ? 'Pause' : 'Play';
}

function btClose() {
  BT.on = false;
  document.getElementById('battle').classList.add('hidden');
}

function btResize() {
  if (!BT.renderer) return;
  const el = document.getElementById('battle');
  const w = el.clientWidth || innerWidth, h = el.clientHeight || innerHeight;
  BT.renderer.setSize(w, h, false);
  BT.cam.aspect = w / h; BT.cam.updateProjectionMatrix();
}

/* ── the step ──────────────────────────────────────────────────────────────────────── */
const KN = 0.5144;                                    // knots to metres per second

function btFrame(now, dt) {
  if (!BT.on) return;
  BT.t += dt;
  const windTo = (BT.wind + 180) * Math.PI / 180;      // where the wind is going
  const fromWind = windTo + Math.PI;                   // where it comes from
  /* Gunfire on the days the record FLAGS action, in fleets whose record carries powder.
     The old test was a regex over the day's prose, and it fired on "A day of no action" —
     5 Aug, the empty day off Beachy Head, drew broadsides for as long as the Action has
     existed, because "no action" contains "Action". And 480 BC has no guns at all, which
     is a fact of the battle record (`powder`), not of the prose. */
  const action = !!BT.spec.campaign[BT.day].a && !!BT.spec.powder;

  /* The camera floats above the water, off the title fleet's flank — fleet 0's own
     center, the local origin. It orbited the MIDPOINT of the two fleets until round 84,
     which was indistinguishable at Gravelines' 110 m and staged pure empty sea at the
     Armada sighting's 7 km: both fleets 3.5 km away at right angles to a view centred
     on the water between them. A fleet is the subject; the range to the other one is
     the card's number and the background's business. */
  /* r421: UNLESS THE HASH NAMES ANOTHER SUBJECT (`&ct=`, btTarget). The fleet is the default, and a frame could not be
     aimed at anything else: the fireships 700 m off or the neck of Myeongnyang 1.5 km off could only be seen from far
     enough away to take in fleet 0 as well. */
  const [cx, cz] = btTarget();
  BT.cam.position.set(cx + BT.dist * Math.cos(BT.lat) * Math.sin(BT.lon),
                      BT.eye + BT.dist * Math.sin(BT.lat) + Math.sin(BT.t * 0.5) * 1.2,
                      cz + BT.dist * Math.cos(BT.lat) * Math.cos(BT.lon));
  BT.cam.lookAt(cx, 12, cz);
  BT.tgtXZ = [cx, cz];

  /* the water goes by a fleet under way: the waves are the sea's, and the frame is the fleet's */
  BT.over.x += BT.wayX * dt; BT.over.y += BT.wayZ * dt;
  const strX = -Math.sin(BT.curTo) * BT.curMs, strZ = Math.cos(BT.curTo) * BT.curMs, hd0 = BT.fleetHd * Math.PI / 180;

  BT.ships.forEach(s => {
    /* the record can say a fleet lies to its anchors (`anc`, by side): the cable holds
       her against a stream her own oar floor could not, her way comes off, and she lies
       head to the pull of the stream and the wind together (btRides, r415). She still
       fights: the gunfire path below never asks the helm. */
    const anchored = btAnchored(s);
    /* r423: the water she is in (btStreamHere), or the day's one stream where there is no field */
    const sv = btStreamHere(s.x, s.z), sX = sv ? sv[0] : strX, sZ = sv ? sv[1] : strZ;
    s.strV = [sX, sZ];
    /* steer for the station — but the helm knows the gate. If the direct course would make
       no way (a square rig ordered dead upwind), she falls to the nearer beat limb and
       holds it, which is what a helmsman with a station to windward actually does. A hull
       with an oar floor or an engine always makes way, so her helm is never clamped. */
    /* r398: A SHIP ON HER STATION HAS A COURSE. Until this round the helm was the bearing of a point she was already standing on,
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
      vx += BT.wayX - sX; vz += BT.wayZ - sZ;
      wantKn = Math.hypot(vx, vz) / KN;
      /* a fleet that meets another bow to bow keeps its bows there: with oars she backs water or rows to hold her place, at
         six tenths of her pace astern (class), and turns only when she is sixty metres out of it */
      const backs = BT.faced && dist < 60 && polarSpeed(s.P, BT.tws, 0) > 0;
      if (backs) wantKn = Math.max(-0.6 * polarSpeed(s.P, BT.tws, 0), (-Math.sin(hd0 + s.face) * vx + Math.cos(hd0 + s.face) * vz) / KN);
      const want = btLies(s, !backs && wantKn > 0.1 ? Math.atan2(-vx, vz) : hd0 + s.face);      // compass bearing of a local vector: x is WEST
      let e = want - s.hd;
      while (e > Math.PI) e -= 2 * Math.PI;
      while (e < -Math.PI) e += 2 * Math.PI;
      s.hd += Math.max(-0.30 * dt, Math.min(0.30 * dt, e)); // a ship does not turn on a pin
    }

    /* ── SPEED FROM THE POLAR — THE ROUTER'S OWN ──────────────────────────────────
       The angle that matters is between the ship's HEAD and where the wind comes FROM.
       0 is head to wind, where a sail ship stops and an oared one does not. */
    let rel = (s.hd - fromWind) * 180 / Math.PI;
    while (rel > 180) rel -= 360;
    while (rel < -180) rel += 360;
    if (anchored) {
      s.spd += (0 - s.spd) * Math.min(1, dt * 0.6);
      let e = btRides(sv) - s.hd; while (e > Math.PI) e -= 2 * Math.PI; while (e < -Math.PI) e += 2 * Math.PI;
      s.hd += Math.max(-0.05 * dt, Math.min(0.05 * dt, e));                 // r415: she swings to her cable, slowly
      s.thru = sv ? Math.sin(s.hd) * sX - Math.cos(s.hd) * sZ               // the stream goes by a ship at anchor
                  : BT.curMs * Math.cos(s.hd - BT.curTo + Math.PI);
    } else {
      const kn = Math.min(wantKn, polarSpeed(s.P, BT.tws, rel));
      s.spd += (kn * KN - s.spd) * Math.min(1, dt * 0.4);
      s.thru = s.spd;
      /* ── OVER THE GROUND IS THROUGH THE WATER PLUS THE STREAM (round 158) ─────────
         The day's tide advects every hull not holding to an anchor. At Myeongnyang the
         staged ebb outruns the sekibune's own oar floor, so the record's stern-first
         drift back through the strait is arithmetic here, not animation. */
      const nx = s.x + (-Math.sin(s.hd) * s.spd + sX - BT.wayX) * dt;
      const nz = s.z + (Math.cos(s.hd) * s.spd + sZ - BT.wayZ) * dt;
      /* a hull does not sail up a hillside: a step that would ground is refused, and she lies
         at the water's edge with her way coming off — the shore is a fact the helm obeys */
      if (!BT.shoreGrid || btAground(s, nx, nz, s.hd) <= Math.max(0, btAground(s, s.x, s.z, s.hd))) { s.x = nx; s.z = nz; }
      else s.spd *= 0.85;
    }

    const o = s.obj;
    o.position.set(s.x, 0, s.z);
    o.rotation.set(0, -s.hd, 0);           // compass to yaw: the frame's one sign, again
    /* r397: on the water that is drawn under her, and as far down as the Earth has fallen away there */
    const off = Math.hypot(s.x - BT.cam.position.x, s.z - BT.cam.position.z);
    const ride = SHIPS_SEA.rideWater(o, s.x, s.z, -s.hd, 'z', s.loa, BT.t, btSeaHere(s, s.x, s.z), s.beam, s.draught, BT.over, off, BT.mesh);
    o.position.y = ride.y - off * off / (2 * 6371000);
    /* she heels away from the wind by the sine of its angle off the bow, and lifts on the
       swell — scaled down to windage alone when her canvas is stowed, because most of the
       heeling moment IS the canvas. Positive rotateZ rolls the +x (PORT) side down in this
       frame, so the sign travels with the chirality fix. */
    const heel = Math.sin(rel * Math.PI / 180) * (0.035 + BT.force * 0.013) * s.heelK;
    o.rotateZ(heel);
    s.off = off;

    /* gunfire, on the days the record says there was gunfire */
    /* Gunfire, on the days the record says there was gunfire — and enough of it. Nine hours
       at musket range put both fleets inside a bank of their own powder smoke thick enough
       that captains complained they could not see the next ship in the line. A polite wisp
       would be the wrong picture. */
    if (action && Math.random() < dt * 1.9) btPuff(s.x, s.z, s.hd, s.loa);
  });

  btStepFire(dt, strX, strZ, windTo);

  /* r398: every hull's wake, nearest first; a ship's way through the water, so one lying to an anchor in a stream has one too */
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

  /* r395: at a near plane of 0.5 m the depth buffer resolves 12 m at ten kilometres, and a low shore and the
     water before it fought. Nothing of a fleet stands 60 m over the water, so the near plane goes out with the height. */
  const nearM = Math.max(0.5, Math.min(120, (BT.cam.position.y - 60) * 0.25));
  if (Math.abs(nearM - BT.cam.near) > 0.02 * BT.cam.near) { BT.cam.near = nearM; BT.cam.updateProjectionMatrix(); }
  BT.sky.position.set(BT.cam.position.x, 0, BT.cam.position.z);
  BT.sea.material.uniforms.uTime.value = BT.t;
  BT.sea.material.uniforms.uCam.value.copy(BT.cam.position);
  if (BT.land && BT.land.visible) {
    BT.land.material.uniforms.uCam.value.copy(BT.cam.position);
    if (!BT.landOld) BT.land.position.set(BT.cam.position.x, 0, BT.cam.position.z);   // r454: the disc's dense middle is under the camera
  }
  /* the tessellated patch rides with the camera; the wave field is a function of world
     position, so sliding the mesh beneath it does not move a single crest */
  BT.sea.position.set(BT.cam.position.x, 0, BT.cam.position.z);
  /* r460: the walk from the day's anchor (the scene's origin), once its patch is in: what the record's fetch is read against */
  if (BT.fetchAmp && BT.shoreGrid && BT.sea.material.uniforms.uHasDepth.value > 1.5 && BT.fetchRefGrid !== BT.shoreGrid) {
    const FT = BT.sea.material.uniforms.uFetchTo.value;
    BT.fetchRefGrid = BT.shoreGrid; FT.w = 0; FT.w = Math.min(FT.z, btFetchM(0, 0)); BT.fetchSeq++;
    btFetchBake('W', BT.wideB || BT.shoreB); BT.fetchNC = null;   // r461: the patch's grid once a day, and the camera's anew
  }
  if (BT.fetchRefGrid && BT.fetchRefGrid === BT.shoreGrid && BT.sea.material.uniforms.uFetchTo.value.w > 0) btFetchNear();
  BT.seaBack.position.copy(BT.sea.position); BT.seaBack.visible = BT.sea.material.uniforms.uHasDepth.value > 1.5;

  if (BT.playing) {
    BT.dayT = (BT.dayT || 0) + dt;
    if (BT.dayT > 9.0) {
      BT.dayT = 0;
      BT.day = (BT.day + 1) % BT.spec.campaign.length;
      document.getElementById('btDay').value = BT.day;
      btSetDay();
    }
  }
  window.SHIPS_HULL.fitSun(BT.sun, BT.keyDir, new THREE.Vector3(BT.tgtXZ[0], 12, BT.tgtXZ[1]), Math.max(60, Math.min(1500, BT.dist * 0.6)));   // r398; r421 on the target
  /* the map is drawn again when a ship has moved or the eye has come nearer, and not for the same scene twice */
  const key = [BT.spec.id, BT.day, BT.t, BT.dist, BT.tgtXZ[0], BT.tgtXZ[1], BT.ships.length, BT.shoreReady, BT.ships.reduce((q, s) => q + s.x + s.z, 0)].join();
  BT.renderer.shadowMap.autoUpdate = false;
  if (key !== BT.shadowKey) { BT.shadowKey = key; BT.renderer.shadowMap.needsUpdate = true; }
  window.SHIPS_HULL.setLight(BT.keyDir, null, BT.sunK, BT.skyK, BT.tint, BT.fire && BT.fire.on && BT.sea.material.uniforms.uFire.value);   // r394; r404 the hour's key, strength and colour; r418 the fireships
  BT.renderer.render(BT.scene, BT.cam);
}

/* ── r417: THE FIRESHIPS ─────────────────────────────────────────────────────────────────────────────────────────────────────
   A day may carry `fire`: [lon, lat, reach], the centre of a line of eight fireships across the stream, and how far aft of the bow
   they burn (a share of the length). The battle names their model (`fireShip`) and the record (fireProvenance): eight merchant ships
   let go on the flood with their main courses and fore courses set and the rudders lashed, "burning furiously in the bows" and then
   "towards the stern". Each drifts with the stream and a knot of the wind's. The flames and the smoke are drawn from the clock alone
   (a fixed draw per particle, so a frozen frame is one picture), and each ship's fire is a light on the water (SEA_FRAG, uFire). */
const BT_FIRE = 8, FIRE_F = 34, FIRE_S = 26;
function btHash(x) { const v = Math.sin(x * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); }
function btFirePts(n, add) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(n), 1));
  g.setAttribute('col', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
  const P = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uPx: { value: 1000 } },
    vertexShader: `attribute float size; attribute vec4 col; uniform float uPx; varying vec4 vC;
      void main(){ vC=col; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=size*uPx/-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec4 vC;
      void main(){ float r=length(gl_PointCoord-0.5); if(r>0.5) discard;
        gl_FragColor=vec4(vC.rgb, vC.a*smoothstep(0.5,${add ? '0.0' : '0.15'},r)); }` }));
  P.frustumCulled = false; P.renderOrder = add ? 12 : 11; BT.scene.add(P);
  return P;
}
function btFire(d) {
  const F = BT.spec.fireShip && d.fire;
  if (F && !BT.fire) {
    const ves = fleetShip(BT.spec, BT.spec.fireShip), proto = window.SHIPS_HULL.buildShip(ves.hull, { fleet: true, set: BT.spec.fireSet });   // r419: the courses set, the rest furled (fireProvenance)
    window.SHIPS_HULL.castShadows(proto);
    BT.fire = { ves, ships: [], flame: btFirePts(BT_FIRE * FIRE_F, true), smoke: btFirePts(BT_FIRE * FIRE_S, false) };
    for (let i = 0; i < BT_FIRE; i++) {
      const o = i ? proto.clone() : proto, holder = new THREE.Group();
      o.rotation.y = Math.PI / 2; o.position.y = -(proto.userData.waterlineY || 0);
      holder.add(o); BT.scene.add(holder); BT.fire.ships.push({ obj: holder, deck: ves.hull.freeboard || 3 });
    }
  }
  if (!BT.fire) return;
  const on = !!F, U = BT.sea.material.uniforms.uFire.value;
  BT.fire.on = on; BT.fire.flame.visible = BT.fire.smoke.visible = on;
  BT.fire.ships.forEach((f, i) => {
    f.obj.visible = on; U[i].w = 0;
    if (!on) return;
    const mLat = 111132, mLon = 111320 * Math.cos(d.lat * Math.PI / 180), cs = BT.curTo, w = 75;
    const a = (i - (BT_FIRE - 1) / 2) * w, b = (btHash(i * 3.7) - .5) * 120;
    f.x = -(d.fire[0] - d.lon) * mLon + Math.cos(cs) * a - Math.sin(cs) * b;
    f.z = (d.fire[1] - d.lat) * mLat + Math.sin(cs) * a + Math.cos(cs) * b;
    f.hd = (d.w + 180 + 20 + (btHash(i * 5.1) - .5) * 50) * Math.PI / 180;      // rudder lashed, sails set: she falls off before the wind
    f.reach = d.fire[2] || .5; U[i].w = 1;
  });
}
function btStepFire(dt, strX, strZ, windTo) {
  const B = BT.fire; if (!B || !B.on) return;
  const ves = B.ves, L = ves.hull.loa, Bm = ves.hull.beam, wx = -Math.sin(windTo), wz = Math.cos(windTo), U = BT.sea.material.uniforms.uFire.value;
  const fp = B.flame.geometry.attributes, sp = B.smoke.geometry.attributes, uPx = BT.renderer.domElement.height / (2 * Math.tan(BT.cam.fov * Math.PI / 360));
  B.flame.material.uniforms.uPx.value = B.smoke.material.uniforms.uPx.value = uPx;
  B.ships.forEach((f, i) => {
    const sv = btStreamHere(f.x, f.z);                  // r423: a fireship drifts with the water she is in, like any hull
    f.x += ((sv ? sv[0] : strX) + wx * KN - BT.wayX) * dt; f.z += ((sv ? sv[1] : strZ) + wz * KN - BT.wayZ) * dt;
    const o = f.obj, off = Math.hypot(f.x - BT.cam.position.x, f.z - BT.cam.position.z);
    o.position.set(f.x, 0, f.z); o.rotation.set(0, -f.hd, 0);
    o.position.y = SHIPS_SEA.rideWater(o, f.x, f.z, -f.hd, 'z', L, BT.t, btSeaHere(f, f.x, f.z), Bm, ves.hull.draught, BT.over, off, BT.mesh).y;
    const ax = -Math.sin(f.hd), az = Math.cos(f.hd), y0 = o.position.y + f.deck + 1;
    const at = (u, v) => [f.x + ax * u * L - az * v * Bm, f.z + az * u * L + ax * v * Bm];
    U[i].set(f.x + ax * L * (.5 - f.reach / 2), y0 + 6, f.z + az * L * (.5 - f.reach / 2), 1);
    for (let j = 0; j < FIRE_F; j++) {                  // a flame: up from the deck in a second or two, leaning down the wind
      const k = i * FIRE_F + j, r1 = btHash(k), r2 = btHash(k + .31), r3 = btHash(k + .57), r4 = btHash(k + .83);
      const ph = (BT.t / (1.2 + r1) + r2) % 1, [x, z] = at(.5 - r3 * f.reach, (r4 - .5) * .8), hgt = ph * (10 + 14 * r1);
      fp.position.setXYZ(k, x + wx * hgt * .4, y0 + hgt, z + wz * hgt * .4);
      fp.size.setX(k, (6 + 8 * r2) * (1 - .55 * ph));
      fp.col.setXYZW(k, 1, .82 - .5 * ph, .45 - .4 * ph, Math.sin(Math.PI * Math.min(1, ph * 1.3)) * .8);
    }
    for (let j = 0; j < FIRE_S; j++) {                  // the smoke: it rises off the flames and goes away down the wind, lit from under
      const k = i * FIRE_S + j, r1 = btHash(k + 9.1), r2 = btHash(k + 9.4), r3 = btHash(k + 9.7);
      const life = 16 + 10 * r1, ph = (BT.t / life + r2) % 1, up = 14 + ph * 110, run = ph * life * (1.2 + BT.force * .9);
      const [x, z] = at(.5 - r3 * f.reach, 0), lit = Math.exp(-up / 28) * .9;
      sp.position.setXYZ(k, x + wx * run, y0 + up, z + wz * run);
      sp.size.setX(k, 12 + ph * 75);
      sp.col.setXYZW(k, .05 + lit, .045 + lit * .42, .04 + lit * .12, Math.min(1, ph * 8) * (1 - ph) * .85);
    }
  });
  [fp, sp].forEach(a => { a.position.needsUpdate = a.size.needsUpdate = a.col.needsUpdate = true; });
}

function btPuff(x, z, hd, loa) {
  const s = BT.sp.find(p => p.life < 0);
  if (!s) return;
  /* a broadside comes out of the SIDE of the ship, which is the whole reason ships fought
     in line: the guns cannot be pointed, only the ship can */
  const side = Math.random() < 0.5 ? 1 : -1;
  const along = (Math.random() - 0.5) * loa * 0.8;
  s.x = x - Math.sin(hd) * along - Math.cos(hd) * side * loa * 0.16;
  s.z = z + Math.cos(hd) * along - Math.sin(hd) * side * loa * 0.16;
  s.y = 4 + Math.random() * 4;
  s.life = 0; s.max = 7.0 + Math.random() * 5.0;
  s.vx = -Math.cos(hd) * side * 7; s.vz = -Math.sin(hd) * side * 7;
}

function btStepSmoke(dt, windTo) {
  const g = BT.smoke.geometry;
  const p = g.attributes.position, sz = g.attributes.size, al = g.attributes.alpha;
  const w = 1.2 + BT.force * 0.9;
  BT.sp.forEach((s, i) => {
    if (s.life < 0) { al.setX(i, 0); return; }
    s.life += dt;
    if (s.life > s.max) { s.life = -1; al.setX(i, 0); return; }
    const f = s.life / s.max;
    s.vx *= 0.94; s.vz *= 0.94;
    s.x += (s.vx - Math.sin(windTo) * w) * dt;
    s.z += (s.vz + Math.cos(windTo) * w) * dt;
    s.y += 1.5 * dt;
    p.setXYZ(i, s.x, s.y, s.z);
    sz.setX(i, 11 + f * 58);
    al.setX(i, Math.sin(Math.min(1, f * 3.2) * Math.PI * 0.5) * (1 - f));
  });
  p.needsUpdate = true; sz.needsUpdate = true; al.needsUpdate = true;
}

addEventListener('resize', btResize);
window.SHIPS_BT = { btDistMax, btAfloat, btSwing, btSwingClear, btAreaTop, btReach, btPyr, btSwingArea, btMoored, btSwingFoul, btOverCable, btAnchorOf, btScope, btHullTop, btOarTop, btKeelTop, btAground, btFoul, btLies, btAnchored, btDayHd, btEnemyBrg, btFaceOf, lonLatUpwind, btKnHere, btGaugeWay, btStreamRecordAt, btFile, btFileAt, btTarget, btStreamOf, btStreamField, btStreamAt, btStreamVel, btStreamHere, btStreamPeak, btRides, btCanvas, btFire, btStepFire, btSetDay, btSunOf, sunDecl, closeBasins, btOpen, btClose, btFrame, btGoDay, btYear, formStation, fleetShip, btShoreElev, btElevLocal, btShoreLoad, btShoreOf, btShoreUse, SHORE_PALS, BT };
