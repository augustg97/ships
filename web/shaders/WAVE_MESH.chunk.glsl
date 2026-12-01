/* ── WHAT A MESH OF WATER CAN CARRY (round 397). uMesh is how far apart its points stand, as a share of their distance from
   its middle. A wave keeps its height while five points stand on it and has lost it at two and a half. sea.js has the same
   law, and floats a hull on what is left. A mesh that gives no uMesh carries everything. */
uniform float uMesh;
float meshVis(float r, float L) { return 1.0 - smoothstep(L / 5.0, L / 2.5, r * uMesh); }
/* ── A CREST HAS ENDS (round 397). One sine to a wave runs unbroken to the horizon, and eight of them cross in a lattice. A real
   train is a narrow band, so its crests are some wavelengths long and come in groups; the phase of each wave is carried back
   and forth along and across its run over nine and fifteen wavelengths, and the pattern travels at the group velocity, half the
   wave's own. sea.js has the same law (crestPhase). Class figures. */
float crestPhase(vec2 X, vec2 d, float k, float w, float t) {
  vec2 n = vec2(-d.y, d.x), Y = X - d * (0.5 * w / k * t);
  return 1.5 * sin(k * 0.11 * dot(n + 0.35 * d, Y) + 37.0 * k) + 1.5 * sin(k * 0.067 * dot(n - 0.60 * d, Y) + 91.0 * k);
}
