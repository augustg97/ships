/* ── THE SUN A SHIP IS LIT BY (round 394). Every shader of the ship is lit in the WORLD's frame: uSun is the
   direction to the scene's own sun, uUp the direction of the sky (the radial up on the globe), uLightK the
   strength of the sun and of the sky, 1 by day. One object in hull.js (SHIP_LIGHT) holds the three, and each
   scene writes it before it draws. Until r394 the normal was in the EYE's frame and the sun a constant, so
   the light stood over the viewer's right shoulder from every bearing and no hull or sail had a shadowed
   side. Include after the precision statement. */
uniform vec3 uSun, uUp, uSunC; uniform vec2 uLightK;   // uSunC: the sun's colour at its height (r403)
const float SUN_K = 0.80, SKY_K = 0.40;   // class: a hazed sky gives about half of what the sun gives a level surface
float sunOn(vec3 N) { return max(dot(N, uSun), 0.0); }
float skyOn(vec3 N) { return 0.5 + 0.5 * dot(N, uUp); }
/* r418: A FIRE LIGHTS THE SHIP. uFire holds up to eight burning ships, each her flames' centre in the scene's world and w 1 while
   she burns (the Action's fireships; every other scene leaves w 0, because setLight zeroes it). Each lights a surface by the cosine
   of its face to her flames and the inverse square of the range, at the colour and strength SEA_FRAG lights the water with, so the
   ship and the sea are lit by one source. 30 m (900 m^2) is about her flames' breadth: nearer than that the fire is not a point.
   No occlusion: a hull behind another takes the light. Every includer declares vP (the world position) before this chunk. */
uniform vec4 uFire[8];
vec3 fireOn(vec3 P, vec3 N) {
  vec3 E = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    if (uFire[i].w <= 0.0) continue;
    vec3 F = uFire[i].xyz - P; float d2 = dot(F, F);
    E += vec3(1.0, 0.48, 0.16) * uFire[i].w * 3000.0 * max(dot(N, F) * inversesqrt(d2), 0.0) / (d2 + 900.0);
  }
  return E;
}
/* opaque paint, wood or plank: sun, sky, and the water's bounce on what faces down */
vec3 shipLit(vec3 col, vec3 N, float sunVis, float skyVis) {
  float bounce = max(0.0, -dot(N, uUp)) * 0.30 * uLightK.x;
  return col * (SKY_K * uLightK.y * skyOn(N) * skyVis + SUN_K * uLightK.x * sunOn(N) * sunVis * uSunC)
       + col * bounce * vec3(0.34, 0.52, 0.62) + col * fireOn(vP, N);
}
#include "SHADOW.chunk.glsl"
