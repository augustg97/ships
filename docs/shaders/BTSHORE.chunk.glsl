/* r407: THE ACTION'S GROUND IS TWO RASTERS. The fine patch (~30 m) covers the water a battle is fought on; the land disc
 * reaches 42 km, and past the fine patch's edge the ground was -30 m, so the coast stopped in a straight line and the land
 * beyond it was sea. The wide patch (150 m, battle.shore.wide) covers 45 km round every day that reaches the fine one; it
 * is drawn outside the fine patch, and the fine one takes over across 1.5 km inside its edge, so there is no step.
 * battle.js btShoreElev is the same rule on the CPU. Degrees in, metres out. */
uniform sampler2D uShoreW;
uniform vec4 uBW;
float btDec(vec3 t){ return (t.r * 65280.0 + t.g * 255.0) / 65535.0 * 20000.0 - 11000.0; }
float btShoreAt(sampler2D sF, vec4 bF, vec2 d){
  float e = -30.0;
  bool w = uBW.z > uBW.x;
  vec2 q = (d - uBW.xy) / max(uBW.zw - uBW.xy, vec2(1e-6));
  if (w && q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) e = btDec(texture2D(uShoreW, vec2(q.x, 1.0 - q.y)).rgb);
  q = (d - bF.xy) / (bF.zw - bF.xy);
  if (q.x <= 0.0 || q.x >= 1.0 || q.y <= 0.0 || q.y >= 1.0) return e;
  float f = btDec(texture2D(sF, vec2(q.x, 1.0 - q.y)).rgb);
  if (!w) return f;
  vec2 m = min(d - bF.xy, bF.zw - d) * vec2(111195.0 * cos(d.y * 0.01745329), 111195.0);
  return mix(e, f, smoothstep(0.0, 1500.0, min(m.x, m.y)));
}
