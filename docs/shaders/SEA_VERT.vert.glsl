precision highp float;
varying vec3 vP; varying vec2 vUv; varying vec3 vN; varying float vCrest;
/* the REST position, before the Gerstner displacement. The coastline is a property of the
   GROUND: the land/water decision must be made where the water column stands, not where
   this instant's wave has carried its surface — sampling at the displaced position opened
   a one-wave-wide seam of backdrop along every coast, flickering with the phase. */
varying vec2 vRest;
varying float vSig;   // r396: the standard deviation of the surface, so a crest is high against its own sea
uniform float uTime, uWind;
/* ── ⚠ AND THE WATER WAS FIXED TO THE SHIP ──────────────────────────────────────────────
   The near-field sea is one mesh at the origin of its own scene, and the scene is anchored
   under the ship. So a given vertex's world position never changes, the only thing moving the
   surface is uTime, and the wave field travels with the hull like a carpet she is standing on.
   She could make sixteen knots and the water beside her would not go anywhere — which is
   exactly what August saw and called "stationary".
   The waves belong to the GROUND, not to the ship. uDrift is how far the anchor has moved
   over the ground since the passage opened, in metres, and adding it to the sampling position
   makes the sea streams past at the ship's own speed without anything else having to know
   she is moving. */
uniform vec2 uDrift;
/* xy = travel direction, z = wavelength in metres, w = amplitude in metres */
uniform vec4 uWave[4];

/* ── GERSTNER WAVES, NOT SINES ────────────────────────────────────────────────────────
   The sea was a FLAT PLANE with a normal map painted on it — PlaneGeometry(1,1,1,1), two
   triangles, no geometry to make a wave out of at all. Every ripple was a lie told by the
   shading, which is why nothing floated and nothing occluded anything.

   A sine wave is symmetric: round crests, round troughs. Real water is not. Water particles
   move in CIRCLES, not up and down, so the surface bunches at the crest and stretches in the
   trough — sharp peaks, broad flat valleys. Gerstner (1802) is exactly that motion: displace
   horizontally by cos as well as vertically by sin, and the crest sharpens for free.

   And the speed is NOT a free parameter. A deep-water gravity wave travels at c = sqrt(g/k),
   so long swell outruns short chop — which is why swell reaches a coast days before the storm
   that raised it, sorted by wavelength. Giving each component its own physical speed is what
   stops a sea looking like a scrolling texture. */
void main() {
  vUv = uv;
  vec3 P = (modelMatrix * vec4(position, 1.0)).xyz;
  vRest = P.xz;
  vec3 acc = vec3(0.0);
  vec3 nrm = vec3(0.0, 1.0, 0.0);
  float crest = 0.0, var = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2  d = normalize(uWave[i].xy);
    float L = uWave[i].z;
    /* ⚠ THE AMPLITUDE ARRIVES FINISHED. It used to be scaled by uWind here as well as in
       sea.js and again in the globe shader — three copies of one law, which is the divergence
       this whole arrangement exists to prevent. seaAmp() in sea.js now folds the wind into the
       uniform before upload, so this shader has no opinion about sea state at all. */
    float A = uWave[i].w;
    float k = 6.2831853 / L;
    float c = sqrt(9.81 / k);                       // deep-water phase speed
    float ph = k * dot(d, P.xz + uDrift) - c * k * uTime;
    float s = sin(ph), co = cos(ph);
    /* steepness, held below the value at which a Gerstner wave folds through itself */
    float Q = min(0.72 / max(k * A * 4.0, 1e-4), 1.0);
    acc.x += Q * A * d.x * co;
    acc.z += Q * A * d.y * co;
    acc.y += A * s;
    nrm.x -= d.x * k * A * co;
    nrm.z -= d.y * k * A * co;
    nrm.y -= Q * k * A * s;
    crest += s * uWave[i].w; var += 0.5 * A * A;
  }
  P += acc;
  vP = P;
  vN = normalize(nrm);
  vCrest = crest; vSig = sqrt(var);
  gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
}
