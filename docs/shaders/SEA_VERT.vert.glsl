precision highp float;
varying vec3 vP; varying vec2 vUv;
/* the REST position, before the Gerstner displacement. The coastline is a property of the
   GROUND: the land/water decision must be made where the water column stands, not where
   this instant's wave has carried its surface — sampling at the displaced position opened
   a one-wave-wide seam of backdrop along every coast, flickering with the phase. */
varying vec2 vRest;
uniform float uTime, uWind;
#include "WAVE_MESH.chunk.glsl"
varying float vFetch;   // r460: log2 of the open water upwind, metres (WAVE_MESH fetchShare); 20 where the view has none
#ifdef BT_TIDE
uniform sampler2D uDepth;
uniform vec4 uShoreB;
uniform vec2 uAnchor;
uniform float uHasDepth;
#include "BTSHORE.chunk.glsl"
/* r460: the rest point's own fetch. Walked at the vertex, which on the Action's disc stands 2.8% of its distance from the next: a
   lagoon 300 m across 2 km off holds six of them. The walk at every pixel would cost forty reads of the ground a pixel.
   Three rays, up the wind and 30 degrees either side, weighted by the square of the cosine as Saville's (1954) fifteen are
   (Research/sea-fetch.py): a wind sea spreads either side of the wind, so the lee of a headland fades out sideways and does not
   end on a line drawn downwind from its point. battle.js btFetchM is the same walk on the CPU. */
float seaFetchAt(vec2 P){
  if (uHasDepth < 1.5 || uFetchTo.z <= 0.0 || uFetchTo.w <= 0.0) return 20.0;
  float lat = uAnchor.y + P.y / 6371000.0, cl = max(0.05, cos(lat));   // SEA_FRAG seaUV
  vec2 d = vec2(uAnchor.x - P.x / (6371000.0 * cl), lat) * 57.29578;
  vec2 m = vec2(1.0 / (111195.0 * cos(d.y * 0.01745329)), -1.0 / 111195.0);   // the scene's metres to degrees east and north
  vec2 w = uFetchTo.xy, s = vec2(-w.y, w.x) * 0.5;
  float f = (btFetchM(uDepth, uShoreB, d, w * m, uFetchTo.z)
           + 0.75 * btFetchM(uDepth, uShoreB, d, (w * 0.8660254 + s) * m, uFetchTo.z)
           + 0.75 * btFetchM(uDepth, uShoreB, d, (w * 0.8660254 - s) * m, uFetchTo.z)) / 2.5;
  return log2(max(min(f * uFetchTo.z / uFetchTo.w, uFetchTo.z), 1.0));
}
#endif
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
uniform float uBack;
uniform vec2 uDrift;
/* xy = travel direction, z = wavelength in metres, w = amplitude in metres */
uniform vec4 uWave[8];   // r397: eight, so a wind's sea has two headings in each of its four bands; a short table leaves the rest at 0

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
  /* r397: a wave is drawn in the mesh only where the mesh has the points to hold it; what it cannot hold is in the
     normal, which SEA_FRAG takes wave by wave at every pixel. Read at a vertex, a 13 m wave on rings 30 m apart came out
     as level bars across the far water. */
  float ring = length(position.xy);
#ifdef BT_TIDE
  vFetch = seaFetchAt(P.xz);   // the ground under the rest point, as SEA_FRAG tests land at vRest
#else
  vFetch = 20.0;
#endif
  for (int i = 0; i < 8; i++) {
    if (uWave[i].w <= 0.0) continue;
    vec2  d = normalize(uWave[i].xy);
    float L = max(uWave[i].z, 0.1);
    /* ⚠ THE AMPLITUDE ARRIVES FINISHED. It used to be scaled by uWind here as well as in
       sea.js and again in the globe shader — three copies of one law, which is the divergence
       this whole arrangement exists to prevent. seaAmp() in sea.js now folds the wind into the
       uniform before upload, so this shader has no opinion about sea state at all. */
    float A = uWave[i].w;
#ifdef BT_TIDE
    A *= fetchShare(uFetchAmp[i], vFetch);
#endif
    float k = 6.2831853 / L;
    float c = sqrt(9.81 / k);                       // deep-water phase speed
    float ph = k * dot(d, P.xz + uDrift) - c * k * uTime + crestPhase(P.xz + uDrift, d, k, c * k, uTime);
    float s = sin(ph), co = cos(ph);
    /* steepness, held below the value at which a Gerstner wave folds through itself */
    float Q = min(0.72 / max(k * A * 4.0, 1e-4), 1.0);
    A *= meshVis(ring, L);
    acc.x += Q * A * d.x * co;
    acc.z += Q * A * d.y * co;
    acc.y += A * s;
  }
  P += acc;
  vP = P;
  gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
  if (uBack > 0.5) gl_Position.z = gl_Position.w * 0.99999;   // r397: the Action's second water stands at the far plane, so it is shaded only where nothing else was drawn
}
