/* r402: THE ELEVATION BETWEEN ITS SAMPLES, for the close-up's land and sea both. The map's texel is 4.9 km, and a texture unit has 256
   steps of weight between two of them: 19 m of ground to a step, so every coast in the close-up was a staircase, and every slope
   a run of flats. The samples are read at their centres and the weights are the shader's own: Catmull and Rom's, which pass
   through the samples and have no crease at a texel's edge, kept between the four samples round the point so that no island stands
   where the map has none. Returns the metres and their two derivatives to a texel; .w is 1 where all four samples are sea and
   the point is (and then the rest is not worked out, which is nearly all of the water). */
uniform float uTexel;
float rsAt(vec2 c) {
  vec3 t = texture2D(uDepth, vec2(fract((c.x + 0.5) * uTexel), (c.y + 0.5) * 2.0 * uTexel)).rgb;
  return (t.r * 65280.0 + t.g * 255.0) / 65535.0 * 20000.0 - 11000.0 - uSeaLevel;
}
vec4 rsRow(vec2 c) { return vec4(rsAt(c + vec2(-1.0, 0.0)), rsAt(c), rsAt(c + vec2(1.0, 0.0)), rsAt(c + vec2(2.0, 0.0))); }
vec4 rsW(float f) { return 0.5 * vec4(((2.0 - f) * f - 1.0) * f, (3.0 * f - 5.0) * f * f + 2.0, ((4.0 - 3.0 * f) * f + 1.0) * f, (f - 1.0) * f * f); }
vec4 rsD(float f) { return 0.5 * vec4((4.0 - 3.0 * f) * f - 1.0, (9.0 * f - 10.0) * f, (8.0 - 9.0 * f) * f + 1.0, (3.0 * f - 2.0) * f); }
vec4 rasterElev(vec2 ll) {
  vec2 p = vec2((ll.x / 6.2831853 + 0.5) / uTexel, (0.5 - ll.y / 3.14159265) * 0.5 / uTexel) - 0.5;
  vec2 i = floor(p), f = p - i;
  vec4 q = vec4(rsAt(i), rsAt(i + vec2(1.0, 0.0)), rsAt(i + vec2(0.0, 1.0)), rsAt(i + vec2(1.0, 1.0)));
  float hi = max(max(q.x, q.y), max(q.z, q.w)), lo = min(min(q.x, q.y), min(q.z, q.w));
  if (hi <= 0.0) return vec4(hi, 0.0, 0.0, 1.0);
  vec4 wx = rsW(f.x), wy = rsW(f.y), dx = rsD(f.x), dy = rsD(f.y);
  vec4 r0 = rsRow(i + vec2(0.0, -1.0)), r1 = rsRow(i), r2 = rsRow(i + vec2(0.0, 1.0)), r3 = rsRow(i + vec2(0.0, 2.0));
  vec4 X = vec4(dot(r0, wx), dot(r1, wx), dot(r2, wx), dot(r3, wx));
  return vec4(clamp(dot(X, wy), lo, hi), dot(vec4(dot(r0, dx), dot(r1, dx), dot(r2, dx), dot(r3, dx)), wy), dot(X, dy), 0.0);
}
