/* ── WHAT STANDS BETWEEN A POINT AND THE SUN (round 395). The scene's own light draws a depth map of the ship, and
   three.js hands it to every ship material (ShipMaterial in hull.js sets lights: true). Until r395 the map fell on
   the masts, rails and fittings and on nothing else. The point is lifted off its surface toward the sun, on the
   side the sun is on, so a sail does not shade itself from either side; nine texels are read about it, with the
   edge ones weighed by where the point stands in its texel. A scene with no map, or a point off it, is in the sun.
   The includer declares uSun. r396: the water takes it too (SEA_FRAG). */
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
  if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0 || c.z < 0.0) return 1.0;
  c.z = min(c.z, 0.9999);                        // r396: the water past the map's far side is behind everything in it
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
