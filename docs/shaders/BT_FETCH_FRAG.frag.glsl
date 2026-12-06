/* r461: THE OPEN WATER UPWIND, BAKED. The fetch is a property of the ground and the day's wind, not of the frame, and r460 walked
   it again at every vertex of the sea on every frame (2.1-2.7 ms a frame on Metal, and the frame harness's SwiftShader runs the
   vertex stage on the CPU). This pass walks it once for every texel of a grid over the ground (battle.js btFetchBake: one grid
   over the last patch the walk can see, one finer grid round the camera), and SEA_VERT reads it back with one texel fetch.
   The walk is r460's (BTSHORE btFetchM): three rays, up the wind and 30 degrees either side, weighted by the square of the cosine
   as Saville's (1954) fifteen are (Research/sea-fetch.py). Written out is log2 of the weighted walk in metres, over 20, raw:
   SEA_VERT reads it against the anchor's own walk (uFetchTo.w), which can change without a new bake. */
precision highp float;
varying vec2 vUv;
uniform vec4 uFetchTo;   // xy where the wind goes, in the scene's metres; z the day's fetch, the farthest worth walking
uniform sampler2D uDepth;
uniform vec4 uShoreB;
uniform vec4 uBakeB;     // the grid's corners, lon0, lat0, lon1, lat1 in degrees; texel centres sit on (i + 0.5) / N
#ifndef BT_TIDE
#define BT_TIDE 1   // the walk reads the coast field, which BTSHORE declares only for the Action (battle.js sets it too)
#endif
#include "BTSHORE.chunk.glsl"
void main() {
  vec2 d = mix(uBakeB.xy, uBakeB.zw, vUv);
  vec2 m = vec2(1.0 / (111195.0 * cos(d.y * 0.01745329)), -1.0 / 111195.0);   // the scene's metres to degrees east and north
  vec2 w = uFetchTo.xy, s = vec2(-w.y, w.x) * 0.5;
  float f = (btFetchM(uDepth, uShoreB, d, w * m, uFetchTo.z)
           + 0.75 * btFetchM(uDepth, uShoreB, d, (w * 0.8660254 + s) * m, uFetchTo.z)
           + 0.75 * btFetchM(uDepth, uShoreB, d, (w * 0.8660254 - s) * m, uFetchTo.z)) / 2.5;
  gl_FragColor = vec4(log2(max(f, 1.0)) / 20.0, 0.0, 0.0, 1.0);
}
