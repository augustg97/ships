/* ── THE SUN A SHIP IS LIT BY (round 394). Every shader of the ship is lit in the WORLD's frame: uSun is the
   direction to the scene's own sun, uUp the direction of the sky (the radial up on the globe), uLightK the
   strength of the sun and of the sky, 1 by day. One object in hull.js (SHIP_LIGHT) holds the three, and each
   scene writes it before it draws. Until r394 the normal was in the EYE's frame and the sun a constant, so
   the light stood over the viewer's right shoulder from every bearing and no hull or sail had a shadowed
   side. Include after the precision statement. */
uniform vec3 uSun, uUp; uniform vec2 uLightK;
const float SUN_K = 0.80, SKY_K = 0.40;   // class: a hazed sky gives about half of what the sun gives a level surface
float sunOn(vec3 N) { return max(dot(N, uSun), 0.0); }
float skyOn(vec3 N) { return 0.5 + 0.5 * dot(N, uUp); }
/* opaque paint, wood or plank: sun, sky, and the water's bounce on what faces down */
vec3 shipLit(vec3 col, vec3 N, float sunVis, float skyVis) {
  float bounce = max(0.0, -dot(N, uUp)) * 0.30 * uLightK.x;
  return col * (SKY_K * uLightK.y * skyOn(N) * skyVis + SUN_K * uLightK.x * sunOn(N) * sunVis)
       + col * bounce * vec3(0.34, 0.52, 0.62);
}
/* ── WHAT STANDS BETWEEN A POINT AND THE SUN (round 395). The scene's own light draws a depth map of the ship, and
   three.js hands it to every ship material (ShipMaterial in hull.js sets lights: true). Until r395 the map fell on
   the masts, rails and fittings and on nothing else. The point is lifted off its surface toward the sun, on the
   side the sun is on, so a sail does not shade itself from either side; nine texels are read about it, with the
   edge ones weighed by where the point stands in its texel. A scene with no map, or a point off it, is in the sun. */
#ifdef USE_SHADOWMAP
uniform bool receiveShadow;
uniform sampler2D directionalShadowMap[NUM_DIR_LIGHT_SHADOWS];
uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS];
struct DirectionalLightShadow { float shadowBias; float shadowNormalBias; float shadowRadius; vec2 shadowMapSize; };
uniform DirectionalLightShadow directionalLightShadows[NUM_DIR_LIGHT_SHADOWS];
float depthAt(vec2 uv) { return dot(texture2D(directionalShadowMap[0], uv), (255.0 / 256.0) / vec4(16777216.0, 65536.0, 256.0, 1.0)); }
float shadowOn(vec3 P, vec3 N) {
  if (!receiveShadow) return 1.0;
  vec3 A = dot(N, uSun) < 0.0 ? -N : N;
  vec4 c = directionalShadowMatrix[0] * vec4(P + A * directionalLightShadows[0].shadowNormalBias, 1.0);
  c.xyz /= c.w; c.z += directionalLightShadows[0].shadowBias;
  if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0 || c.z > 1.0 || c.z < 0.0) return 1.0;
  vec2 sz = directionalLightShadows[0].shadowMapSize, t = c.xy * sz - 0.5, i = floor(t), f = t - i;
  float s = 0.0;
  for (int y = -1; y <= 2; y++) for (int x = -1; x <= 2; x++) {
    vec2 o = vec2(float(x), float(y));
    float wx = x == -1 ? 1.0 - f.x : (x == 2 ? f.x : 1.0), wy = y == -1 ? 1.0 - f.y : (y == 2 ? f.y : 1.0);
    s += wx * wy * step(c.z, depthAt((i + o + 0.5) / sz));
  }
  return s / 9.0;
}
#else
float shadowOn(vec3 P, vec3 N) { return 1.0; }
#endif
