/* ── WHAT A MESH OF WATER CAN CARRY (round 397). uMesh is how far apart its points stand, as a share of their distance from
   its middle. A wave keeps its height while five points stand on it and has lost it at two and a half. sea.js has the same
   law, and floats a hull on what is left. A mesh that gives no uMesh carries everything. */
uniform float uMesh;
float meshVis(float r, float L) { return 1.0 - smoothstep(L / 5.0, L / 2.5, r * uMesh); }
