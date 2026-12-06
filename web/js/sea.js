/* ── THE SEA SURFACE, DEFINED ONCE ──────────────────────────────────────────────────────
 *
 * ⚠ THE ONE THING THAT MUST NOT HAPPEN HERE IS TWO MODELS OF ONE NUMBER. If the shader draws
 * the water from one wave sum and the ships are floated on another, every hull sits at a
 * height nothing on screen agrees with — and it would look almost right, which is the worst
 * kind of wrong. This project has been bitten by that class repeatedly: the Yard's rig-height
 * estimate against the real spar, the stern lights sized alongside the transom, the rig note
 * restating the polar figures and drifting from them.
 *
 * So the WAVE TABLE below is the single source. It is uploaded to SEA_VERT as the `uWave`
 * uniform and it is read by `seaAt()` for buoyancy. The GLSL loop and the JS loop are eight
 * lines each and are deliberately written to mirror one another line for line, so a
 * divergence is visible by reading them side by side.
 *
 * Each entry: [dirX, dirZ, wavelength m, amplitude m]. The set is a crude but honest sea
 * state: one long swell, a second swell crossing it at an angle, and two shorter wind-chop
 * components. Real seas are always at least two systems at once — the swell left by a distant
 * storm and the chop raised by whatever the wind is doing now — and a single train is the
 * giveaway of a fake ocean.
 *
 * Speed is NOT stored, because it is not free: a deep-water gravity wave runs at c = sqrt(g/k).
 * Both implementations derive it.
 */
const SEA_WAVES = [
  [ 1.000,  0.160, 118.0, 1.30],   // the long swell
  [ 0.820, -0.570,  61.0, 0.72],   // a second swell across it
  [ 0.550,  0.840,  27.0, 0.31],   // wind chop
  [-0.310,  0.950,  13.0, 0.14],   // and the short stuff
];

/* ── HOW BIG THE SEA IS, FOR A GIVEN WIND ───────────────────────────────────────────────
 * ⚠ THE FIRST LAW WAS A * (0.30 + 0.070 * U), WHICH IS BARELY A LAW AT ALL. Across the entire
 * range this model ever sees — 2 m/s in the horse latitudes to 10 m/s in the Southern Ocean —
 * it changes wave height by 1.7 times. So a clipper in the Roaring Forties and a steamer on a
 * glassy July afternoon off Devon sailed in visibly the same water, and the wind field the app
 * spends a whole layer displaying made no difference to what the sea looked like.
 *
 * Wave height goes with the SQUARE of wind speed, not with it. The Sverdrup–Munk–Bretschneider
 * relation for a fully developed sea is Hs ~ 0.021 U^2: a 4 m/s breeze raises 0.34 m, 9 m/s
 * raises 1.7 m, and a 15 m/s gale raises 4.7 m — a fourteenfold range where there was a 1.7.
 * That is the difference between a sea state and a texture.
 *
 * TWO THINGS ARE NOT SCALED BY THE LOCAL WIND, and both matter:
 *   * SWELL, which was raised somewhere else. A calm does not flatten the ocean; it leaves the
 *     old swell running under it, and a long low swell on a windless day is one of the most
 *     recognisable things at sea. The two swell components keep a floor.
 *   * CHOP, which is entirely local and does go to nothing in a calm. It has no floor.
 *
 * ── AND IT IS COMPUTED IN ONE PLACE ────────────────────────────────────────────────────
 * This scaling used to be written three times: here, in SEA_VERT, and again in the globe's
 * fragment shader. Three copies of one formula is the exact failure this file's opening note
 * warns about, so the amplitude is now folded into the uniform BEFORE upload. The shaders get
 * a finished number and have no wind term left to disagree about. */
const SWELL_FLOOR = [0.34, 0.22, 0.0, 0.0];        // fraction retained in a flat calm

function seaAmp(i, wind) {
  const U = wind === undefined ? 7.0 : Math.max(0, wind);
  const hs = 0.021 * U * U;                        // significant wave height, metres
  const ref = 0.021 * 7.0 * 7.0;                   // the table is written for a 7 m/s sea
  const f = Math.min(4.2, hs / ref);               // capped: this is not a survival model
  return SEA_WAVES[i][3] * Math.max(SWELL_FLOOR[i], f);
}

/* r397: A SEA IS A WIND, whose table is the one above, OR A TABLE OF ITS OWN ([dirX, dirZ, wavelength, amplitude] up to eight times,
   the amplitude finished). Everything here that asks about water takes either. */
function seaTable(sea) { return Array.isArray(sea) ? sea : SEA_WAVES.map((w, i) => [w[0], w[1], w[2], seaAmp(i, sea)]); }

/* ── A WIND'S OWN SEA, ON THE WATER IT HAS BLOWN OVER (round 397) ───────────────────────────────────
   The waves of a strait are not the ocean's. The Shore Protection Manual (1977) gives the significant height and period from
   the wind U (m/s), the fetch F (m) and the depth d (m); a wind that has blown for 12 hours has raised no more than the fetch that
   12 hours' growth is equal to. The energy is laid over four bands of a JONSWAP spectrum, and
   in each band over two waves that run either side of the wind, farther off it as they are shorter, and a little apart in frequency
   (class figures): one wave to a band came out as parallel ridges to the horizon, and a wind sea's crests are short. `to` is where the wind goes, a compass bearing in
   radians, in the frame where +x is west and +z is north. */
function windSea(U, F, d, to) {
  const g = 9.81, th = Math.tanh; U = Math.max(0.5, U);
  let lo = 0, hi = 16;
  for (let n = 0; n < 40; n++) { const m = (lo + hi) / 2;
    if (6.5882 * Math.exp(Math.sqrt(Math.max(0, 0.0161 * m * m - 0.3692 * m + 2.2024)) + 0.8798 * m) < g * 43200 / U) lo = m; else hi = m; }
  const X = Math.min(g * (isFinite(F) ? F : 8e5) / (U * U), Math.exp(lo)), D = g * (d || 200) / (U * U);
  const a = th(0.530 * Math.pow(D, 0.75)), b = th(0.833 * Math.pow(D, 0.375));
  const Hs = 0.283 * U * U / g * a * th(0.0125 * Math.pow(X, 0.42) / a), Tp = 7.54 * U / g * b * th(0.077 * Math.pow(X, 0.25) / b) / 0.95;
  const J = f => Math.pow(f, -5) * Math.exp(-1.25 * Math.pow(f, -4)) * Math.pow(3.3, Math.exp(-(f - 1) * (f - 1) / (2 * (f < 1 ? 0.0049 : 0.0081))));
  const B = [[0.6, 0.92], [0.92, 1.12], [1.12, 1.7], [1.7, 3.5]].map(([p, q]) => { let e = 0, m = 0; for (let n = 0; n < 40; n++) { const f = p + (q - p) * (n + 0.5) / 40, j = J(f) * (q - p) / 40; e += j; m += j * f; } return [e, m / e]; });
  const E = B.reduce((q, w) => q + w[0], 0), off = [[11, -15], [17, -12], [31, -26], [48, -41]], out = [];
  B.forEach(([e, f], i) => off[i].forEach((a, n) => { const h = to + a * Math.PI / 180, F = f * (n ? 0.965 : 1.035); out.push([-Math.sin(h), Math.cos(h), g * Tp * Tp / (6.2831853 * F * F), Math.sqrt(Hs * Hs / 16 * e / E)]); }));
  return Object.assign(out, { Hs, Tp });
}

/* r460: WAVE i'S SHARE OF ITS OWN AMPLITUDE ON WATER WHOSE OWN FETCH IS SHORTER THAN THE DAY'S, at 125, 500, 2000 and 8000 m
   (WAVE_MESH fetchShare). The local sea is windSea's, the same wind over min(f, F); its spectrum is read over the frequencies of
   the day's band that wave i stands in, and the share is the root of the energy there over the day's. A shorter fetch puts the
   peak higher, so the long bands empty first. Capped at 1: no water is drawn rougher than the day's open sea. */
function fetchAmp(U, F, d) {
  const g = 9.81, day = windSea(U, F, d, 0), lv = [125, 500, 2000, 8000];
  const J = f => f <= 0 ? 0 : Math.pow(f, -5) * Math.exp(-1.25 * Math.pow(f, -4)) * Math.pow(3.3, Math.exp(-(f - 1) * (f - 1) / (2 * (f < 1 ? 0.0049 : 0.0081))));
  const I = (p, q) => { let e = 0; for (let n = 0; n < 60; n++) e += J(p + (q - p) * (n + 0.5) / 60) * (q - p) / 60; return e; };
  const E = I(0.6, 3.5), BANDS = [[0.6, 0.92], [0.92, 1.12], [1.12, 1.7], [1.7, 3.5]];
  const share = lv.map(f => {
    if (!(f < F)) return BANDS.map(() => 1);
    const loc = windSea(U, f, d, 0), r = loc.Tp / day.Tp;   // the day's band, in the local sea's own frequencies
    return BANDS.map(([p, q]) => Math.min(1, Math.sqrt((loc.Hs * loc.Hs * I(p * r, q * r)) / Math.max(1e-12, day.Hs * day.Hs * I(p, q)))));
  });
  const out = [0, 1, 2, 3, 4, 5, 6, 7].map(i => share.map(s => s[i >> 1]));
  out.tp = lv.map(f => f < F ? Math.min(1, windSea(U, f, d, 0).Tp / day.Tp) : 1);   // the local peak period over the day's
  return out;
}

/* r460: WAVE_MESH.chunk.glsl's fetchShare, line for line: a's four shares at 125, 500, 2000 and 8000 m, lf log2 of the fetch, F the day's */
function fetchShare(a, lf, F) {
  if (!(F > 0)) return 1;
  const lF = Math.log2(F);
  if (lf >= lF) return 1;
  const L = [6.9658, 8.9658, 10.9658, 12.9658].map(l => Math.min(l, lF));
  const seg = (l0, l1, v0, v1) => v0 + (v1 - v0) * Math.min(1, Math.max(0, (lf - l0) / Math.max(l1 - l0, 1e-3)));
  if (lf < L[0]) return a[0] * Math.sqrt(Math.pow(2, lf) / 125);
  if (lf < L[1]) return seg(L[0], L[1], a[0], a[1]);
  if (lf < L[2]) return seg(L[1], L[2], a[1], a[2]);
  if (lf < L[3]) return seg(L[2], L[3], a[2], a[3]);
  return seg(L[3], lF, a[3], 1);
}
/* r460: the day's table as the water at fetch 2^lf carries it (SEA_VERT draws the same) */
function fetchTable(sea, FA, lf, F) { return seaTable(sea).map((w, i) => [w[0], w[1], w[2], w[3] * fetchShare(FA[i], lf, F)]); }

/* WAVE_MESH.chunk.glsl's crestPhase, line for line. */
function crestPhase(x, z, dx, dz, k, w, t) {
  const nx = -dz, nz = dx, v = 0.5 * w / k * t, a = x - dx * v, b = z - dz * v;
  return 1.5 * Math.sin(k * 0.11 * ((nx + 0.35 * dx) * a + (nz + 0.35 * dz) * b) + 37.0 * k) + 1.5 * Math.sin(k * 0.067 * ((nx - 0.60 * dx) * a + (nz - 0.60 * dz) * b) + 91.0 * k);
}

/* WAVE_MESH.chunk.glsl's law: what a mesh whose points stand `mesh` of their distance apart still draws of a wave at r. */
function meshVis(r, L, mesh) { const k = Math.max(0, Math.min(1, ((r * (mesh || 0)) - L / 5) / (L / 5))); return 1 - k * k * (3 - 2 * k); }
function seaDrawn(sea, r, mesh) { return seaTable(sea).map(w => [w[0], w[1], w[2], w[3] * meshVis(r, w[2], mesh), w[3]]); }

/* ── A HULL ON THE WATER THAT IS DRAWN UNDER HER, in every scene (round 397; rideSea had it at sea alone). x, z in the scene; `drift`
   is the water's uDrift; `r` her distance from the middle of the mesh. `along` is the local axis her length lies on: 'z' at sea and in
   the Action, where a holder is turned by her course, 'x' in the Shipwright. Until r397 the Action's ships rose and fell by a
   sine of their own, and the Shipwright's floated as if she had never been turned, with her roll the wrong way over. */
function rideWater(o, x, z, yaw, along, loa, t, sea, beam, draught, drift, r, mesh) {
  const T = seaDrawn(sea, r || 0, mesh), D = drift || { x: 0, y: 0 }, q = restAt(x + D.x, z + D.y, t, T);
  const f = floatShip(o, q.x, q.z, along === 'z' ? Math.PI / 2 - yaw : -yaw, loa, t, T, beam, draught);
  o.rotation.order = 'YXZ';
  if (along === 'z') { o.rotation.x = -f.pitch; o.rotation.z = -f.roll; } else { o.rotation.z = f.pitch; o.rotation.x = -f.roll; }
  return f;
}

/* Flattened for the uniform, with the amplitude already scaled, so the shader and this file
   cannot fall out of step — there is nothing left for them to compute independently. */
/* r398: no water farther from a hull than this (squared) is touched by her wake: shipWake's own length, and the wedge's half-breadth at the end of it */
function wakeReach2(loa, beam, kn) {
  const len = loa * 6 * Math.min(1.5, Math.max(0.25, kn / 16)), a = Math.max(len, loa), b = (a + loa / 2) * 0.3536 + beam * 1.7;
  return a * a + b * b;
}
function seaWaveUniform(wind) {
  return Array.from({ length: 8 }, (_, i) => { const w = seaTable(wind)[i] || [1, 0, 1, 0]; return new THREE.Vector4(w[0], w[1], w[2], w[3]); });
}

/* Re-scale an existing uniform array in place, for views whose wind changes as the camera or
   the ship moves. Mutating beats rebuilding: a fresh array every frame would replace the
   uniform's identity and force three.js to re-upload the whole thing. */
/* The distance at which a 2 m ripple falls below one pixel, which is where it stops being
   worth drawing. One law, handed to every view that draws water — the Sea, the Passage, the
   Shipwright and the Action — so none of them can quietly get a different ocean. */
function rippleRange(camera, pxHeight) {
  const fov = (camera && camera.fov) || 34;
  const px = Math.max(200, pxHeight || 900);
  return 2.0 * px / (2.0 * Math.tan(fov * Math.PI / 360));
}

function updateWaveUniform(arr, wind) {
  if (!arr) return arr;
  const T = seaTable(wind);
  arr.forEach((u, i) => { const w = T[i] || [1, 0, 1, 0]; u.set(w[0], w[1], w[2], w[3]); });
  return arr;
}

/* ── seaAt: the height and slope of the water at a point ────────────────────────────────
 * Mirrors the loop in SEA_VERT exactly. Returns the displaced height and the surface normal,
 * which between them are everything needed to float a hull: heave from y, pitch and roll from
 * the normal.
 *
 * Note it returns the height at the UNDISPLACED x,z. Gerstner moves water horizontally too, so
 * strictly one should invert the displacement to find which particle is under the ship. For a
 * hull many times longer than the horizontal excursion the error is far below the amplitude,
 * and the alternative is a fixed-point solve per ship per frame.
 */
function seaAt(x, z, t, wind) {
  const T = seaTable(wind);
  let y = 0, nx = 0, nz = 0, ny = 1;
  for (let i = 0; i < T.length; i++) {
    const W = T[i];
    const dl = Math.hypot(W[0], W[1]) || 1;
    const dx = W[0] / dl, dz = W[1] / dl;
    const L = W[2];
    const A = W[3];
    const k = 6.2831853 / L;
    const c = Math.sqrt(9.81 / k);
    const ph = k * (dx * x + dz * z) - c * k * t + crestPhase(x, z, dx, dz, k, c * k, t);
    const s = Math.sin(ph), co = Math.cos(ph);
    const Q = Math.min(0.72 / Math.max(k * (W[4] === undefined ? A : W[4]) * 4.0, 1e-4), 1.0);
    y  += A * s;
    nx -= dx * k * A * co;
    nz -= dz * k * A * co;
    ny -= Q * k * A * s;
  }
  const n = Math.hypot(nx, ny, nz) || 1;
  return { y, nx: nx / n, ny: ny / n, nz: nz / n };
}

/* r396: the resting point of the water that stands at x, z now: Gerstner's motion carries each point of the surface sideways by as
   much as it lifts it. Mirrors acc.xz in SEA_VERT; three steps bring it within a centimetre. */
function restAt(x, z, t, wind) {
  let a = x, b = z;
  const T = seaTable(wind);
  for (let n = 0; n < 3; n++) {
    let ox = 0, oz = 0;
    for (let i = 0; i < T.length; i++) {
      const W = T[i], dl = Math.hypot(W[0], W[1]) || 1, dx = W[0] / dl, dz = W[1] / dl;
      const A = W[3], k = 6.2831853 / W[2], om = Math.sqrt(9.81 * k), co = Math.cos(k * (dx * a + dz * b) - om * t + crestPhase(a, b, dx, dz, k, om, t));
      const Q = Math.min(0.72 / Math.max(k * (W[4] === undefined ? A : W[4]) * 4.0, 1e-4), 1.0);
      ox += Q * A * dx * co; oz += Q * A * dz * co;
    }
    a = x - ox; b = z - oz;
  }
  return { x: a, z: b };
}

/* ── float a ship on it ─────────────────────────────────────────────────────────────────
 * ⚠ THE OLD VERSION SAMPLED THE SURFACE AT THREE POINTS AND A SUPERCARRIER BOBBED LIKE A
 * DINGHY. Bow, amidships, stern, mean them for heave, bow-minus-stern for pitch. The instinct
 * was right — a hull averages the sea under itself — but three samples cannot average a wave
 * shorter than the ship. A 337 m carrier spans nearly three of the 118 m swells and twelve of
 * the 27 m chop; sampled at three points, the bow and stern can sit on crests with the middle
 * in a trough, and the "average" is then a number with no physical meaning that swings with the
 * full amplitude of the sea. The ship had no size and no weight. It was a decal on the surface.
 *
 * ── WHAT A HULL ACTUALLY DOES, AND IT HAS A CLOSED FORM ────────────────────────────────
 * Heave is the MEAN surface elevation over the waterplane, pitch and roll its first moments.
 * For a sinusoidal wave those integrals are exact, so there is no need to sample at all:
 *
 *     mean over a length L of  A·sin(φ₀ + k·μ·s)  =  A·sin(φ₀) · sinc(kμL/2)
 *
 * with μ the cosine of the angle between the wave's direction and the hull's axis. That sinc
 * is the whole of the "big ships are steady" phenomenon, and it is geometry, not a fudge:
 *
 *     carrier (337 m) in the 118 m swell, head on → sinc(8.97) = 0.049
 *     dugout   (8.6 m) in the same swell          → sinc(0.23) = 0.991
 *
 * The carrier feels five per cent of a swell the dugout rides in full. Nothing was tuned to
 * make that happen; it falls out of integrating along the hull instead of poking it three times.
 * The moment integral for the slopes has a closed form too — `slopeFilter` below, which tends
 * to 1 for waves long against the hull, i.e. to the plain surface slope, as it must.
 *
 * ── AND THEN THERE IS MASS, WHICH GEOMETRY DOES NOT CARRY ──────────────────────────────
 * The length filter barely touches ROLL, because ships are narrow: the carrier's 41 m beam
 * still reads 89% of the swell's athwartships slope. What actually stops her rolling is
 * inertia. A ship is a damped oscillator with a natural period, and its response to forcing at
 * frequency ω is the classic magnification factor 1/√((1−r²)² + (2ζr)²), r = ω/ωₙ: it follows
 * forcing slower than itself, ignores forcing faster than itself, and resonates in between.
 * Roll period from the IMO weather-criterion formula, T = 2CB/√GM, which for these hulls gives
 * about 17 s for the carrier against 3.5 s for the dugout — so a 7 s sea drives one near its
 * resonance and is far too quick for the other to answer at all.
 *
 * Heave and pitch are left to the length filter alone. Their natural periods are short enough
 * (~6 s for a big hull) to sit near the sea's own, so an inertial term there would AMPLIFY;
 * and for exactly the hulls in question the sinc has already reduced the forcing by an order
 * of magnitude, which is the term that dominates. Modelling it would be arithmetic on a
 * quantity that is already negligible, and it would be tuned rather than derived.
 */
function sinc(x) {
  const a = Math.abs(x);
  return a < 1e-3 ? 1 - x * x / 6 : Math.sin(x) / x;
}

/* The first moment of a sinusoid over a span, normalised so that it returns the plain surface
   slope when the wave is long against the span. Derived, not fitted: the least-squares slope
   over [-S/2, S/2] is (12/S³)∫ s·η ds, which for η = A sin(φ₀ + a s) gives
   A cos(φ₀) · a · 3(sin u − u cos u)/u³ with u = aS/2. The series below is that expression's
   own expansion, needed because the closed form is 0/0 at u = 0. */
function slopeFilter(u) {
  const a = Math.abs(u);
  if (a < 1e-3) return 1 - u * u / 10;
  return 3 * (Math.sin(u) - u * Math.cos(u)) / (u * u * u);
}

/* The roll oscillator's period is computed inside floatShip from her own dimensions: the IMO
   weather-criterion form T = 2CB/√GM, with the metacentric height estimated at 0.055·B. These
   hulls carry no GM in the data, and across the fleet that fraction spans the range real ships
   occupy — stiff warship to tender merchantman — without inventing a number per ship that
   nobody ever measured. */

function floatShip(obj, x, z, heading, lengthM, t, wind, beamM, draughtM) {
  const L = Math.max(0.5, lengthM);
  const B = Math.max(0.2, beamM || L / 7.0);
  const d = Math.max(0.05, draughtM || L / 20.0);

  const hx = Math.cos(heading), hz = Math.sin(heading);   /* along the hull  */
  const tx = -hz, tz = hx;                                /* athwartships    */

  /* the roll oscillator, from her own dimensions */
  const Troll = 2 * Math.max(0.20, 0.373 + 0.023 * (B / d) - 0.043 * (L / 100))
                  * B / Math.sqrt(0.055 * B);
  const wn = 6.2831853 / Math.max(0.5, Troll);
  const ZETA = 0.10;                                      /* lightly damped, as roll is */

  let y = 0, pitch = 0, roll = 0;
  const T = seaTable(wind);
  for (let i = 0; i < T.length; i++) {
    const W = T[i];
    const dl = Math.hypot(W[0], W[1]) || 1;
    const dx = W[0] / dl, dz = W[1] / dl;
    const A = W[3];
    const k = 6.2831853 / W[2];
    const c = Math.sqrt(9.81 / k);
    const ph = k * (dx * x + dz * z) - c * k * t + crestPhase(x, z, dx, dz, k, c * k, t);
    const s = Math.sin(ph), co = Math.cos(ph);

    const muL = dx * hx + dz * hz;        /* cos of the wave's angle to her axis */
    const muB = dx * tx + dz * tz;
    const uL = k * muL * L * 0.5, uB = k * muB * B * 0.5;
    const fL = sinc(uL), fB = sinc(uB);

    /* heave: the mean over the waterplane. The two axes separate, so it is one sinc each. */
    y += A * s * fL * fB;
    /* pitch and roll: first moments, each averaged across the other axis */
    pitch += A * co * (k * muL) * slopeFilter(uL) * fB;
    const rawRoll = A * co * (k * muB) * slopeFilter(uB) * fL;
    /* ...and roll alone answers through her inertia rather than instantly */
    const r = (c * k) / wn;
    roll += rawRoll / Math.sqrt((1 - r * r) * (1 - r * r) + (2 * ZETA * r) * (2 * ZETA * r));
  }

  obj.position.y = y;
  return { pitch: Math.atan(pitch), roll: Math.atan(roll), y };
}

/* ── THE OARSTROKE ──────────────────────────────────────────────────────────────────────
 * ⚠ AN OARSTROKE IS NOT A SINE WAVE, and that asymmetry is the whole look of it. The blade is
 * only in the water for about a THIRD of the cycle. That third — the drive — is short, hard
 * and fast; the other two thirds are the recovery, swinging the loom forward through the air,
 * and it is slower because nothing is resisting it. A sine wave spends equal time in both and
 * reads instantly as a machine rather than as men pulling.
 *
 * Two rotations make it: a fore-and-aft SWEEP about the vertical (the stroke itself), and a
 * rise and fall about the horizontal (catch, and lifting clear at the finish). The blade
 * feathers on the recovery — turned flat so it does not catch the wind or a wave top — which
 * on a real crew is the most visible single thing about the stroke.
 *
 * The three banks of a trireme do not enter together. The thranite oar above reaches the water
 * a fraction after the thalamite below it, because it is longer and swings through a bigger
 * arc from further outboard; the ripple down the banks is what a trireme actually looked like.
 *
 * Rate: a trireme cruised near 30 strokes a minute and could sprint far above it. Olympias
 * turned 180 degrees inside two and a half ship-lengths at racing rate.
 */
const STROKES_PER_MIN = 31;

/* scratch for the ro branch — allocated once, never per frame */
const RO_Q = new THREE.Quaternion(), RO_R = new THREE.Quaternion();
const RO_Y = new THREE.Vector3(0, 1, 0), RO_Z = new THREE.Vector3(0, 0, 1);

function animateOars(root, t) {
  if (!root) return;
  const period = 60 / STROKES_PER_MIN;
  root.traverse(o => {
    const d = o.userData && o.userData.oar;
    if (!d) return;
    /* ── THE RO NEVER LEAVES THE WATER (round 115) ───────────────────────────────────
       Sculling is the other answer to the oar. The blade stays buried and works like a
       fish's tail: a yaw stroke athwartships with a roll about the loom a quarter-phase
       ahead of it, so the flat of the blade always meets the water at an angle that
       drives — a screw, not a lever. No catch, no recovery, no feather; and each man
       keeps his own time, so the fan reads as forty men, not one machine. */
    if (d.style === 'ro') {
      const w = 2 * Math.PI * ((t / period) + d.ph);
      RO_Q.setFromAxisAngle(RO_Y, Math.sin(w) * 0.10);
      RO_R.setFromAxisAngle(RO_Z, Math.cos(w) * 0.30);
      o.quaternion.copy(d.qRest).multiply(RO_Q).multiply(RO_R);
      return;
    }
    const ph = ((t / period) + d.bank * 0.075) % 1.0;
    const DRIVE = 0.36;

    /* ── ⚠ THE BLADES NEVER WENT IN THE WATER ────────────────────────────────────────
       The first version moved the oars between 19 and 9 degrees below horizontal — so they
       stood out from the hull almost flat, all 170 of them, splayed like a fan, and not one
       ever touched the sea. An oar that never enters the water is not rowing; it is waving.

       These are the angles the geometry actually needs. The looms pivot at the thole, well
       above the waterline, so the blade only reaches the sea at a real angle of depression:
       BURIED through the drive, and lifted clear — but only just clear, because lifting more
       than you must is wasted effort and a trireme's oarsmen had 170 strokes a minute between
       them to think about. */
    const DOWN_IN = 0.30;       // buried: the blade end down, about 17 degrees
    const DOWN_OUT = 0.02;      // recovering: blade just skimming clear
    let sweep, tilt, feather;
    if (ph < DRIVE) {
      /* the drive. Blade buried, hauling aft, and the pull is EVEN — a crew that snatches
         loses the blade. Slightly deeper at mid-stroke where the load is greatest. */
      const k = ph / DRIVE;
      sweep = Math.cos(Math.PI * k);
      tilt = DOWN_IN - 0.03 * Math.sin(Math.PI * k);
      feather = 0.0;                                  // square in the water, or it slips
    } else {
      /* the recovery. Out, forward, and FEATHERED — turned flat so it does not catch the
         wind or clip a wave top. Eased, because a body swinging a 9 m loom cannot jerk. */
      const k = (ph - DRIVE) / (1 - DRIVE);
      const e = 0.5 - 0.5 * Math.cos(Math.PI * k);
      sweep = -1.0 + 2.0 * e;
      tilt = DOWN_IN + (DOWN_OUT - DOWN_IN) * Math.sin(Math.PI * k);
      /* feather in fast after the blade leaves the water, square up again before the catch */
      feather = Math.sin(Math.PI * Math.pow(k, 0.75));
    }
    /* ── THE ARC COMES FROM THE ROWER, NOT FROM TASTE ────────────────────────────────
       A seated man on a fixed thwart swings his body and draws his arms through about a
       metre. On a loom 1.1 m inboard of the thole that is an arc of roughly 0.9 rad — call it
       ±26 degrees either side of square. Wider than that and he has run out of body; it is
       the reach that limits a fixed-seat stroke, which is exactly why the sliding seat was
       such a large change when it finally came. */
    const HANDLE_TRAVEL = 1.00, INBOARD = 1.10;
    const ARC = HANDLE_TRAVEL / INBOARD / 2;           // half-angle, radians
    o.rotation.y = d.restY + d.sgn * sweep * ARC;
    o.rotation.x = tilt;                               // the oar lies along Z, so tilt is about X
    o.rotation.z = feather * 1.35 * d.sgn;             // and feather is about its own axis
  });
}

/* ── THE PADDLE WHEEL TURNS ─────────────────────────────────────────────────────────────
 * ⚠ And its rate is not free. A paddle wheel is a wheel rolling on the water: the float at
 * the rim has to travel sternward at about the ship's own speed through the sea, or the wheel
 * is either slipping — churning water it has already thrown — or being dragged round by the
 * ship, which is worse. So the angular rate comes from the SHIP'S SPEED and the WHEEL'S
 * RADIUS, not from whatever looked about right:
 *
 *     omega = v / R,  with a slip factor, because a real wheel always slips a little.
 *
 * Great Eastern made 8.2 kn = 4.2 m/s on a wheel of radius 8.5 m, which is 0.5 rad/s, or
 * about 4.7 revolutions a minute. That is SLOW — much slower than instinct suggests — and it
 * is why period photographs of paddle steamers under way rarely show the wheel blurred.
 */
function animateWheels(root, t, speedKn) {
  if (!root) return;
  const v = (speedKn || 8) * 0.5144;                    // knots to m/s
  root.traverse(o => {
    const d = o.userData && o.userData.wheel;
    if (!d) return;
    const omega = (v / Math.max(1, d.R)) * 0.88;        // 12% slip, which a real wheel has
    /* the wheel turns about the athwartships axis, and the two sides turn the same way seen
       from their own side — so the sign flips with the side you are looking from */
    o.rotation.z = -d.sgn * omega * t;
  });
}

window.SHIPS_SEA = { fetchAmp, fetchShare, fetchTable, crestPhase, seaTable, windSea, meshVis, seaDrawn, rideWater, wakeReach2, restAt, rippleRange, SEA_WAVES, seaWaveUniform, updateWaveUniform, seaAmp, seaAt, floatShip,
                     animateOars, animateWheels };
