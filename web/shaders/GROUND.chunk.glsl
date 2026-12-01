/* r402: WHAT GROWS ON THE GROUND, BY ITS CLIMATE. uClim is fields/climate.png, baked from CRU CL 2.0 (New et al. 2002, stations of
   1961-1990) by r402/scripts/bake_ground.py: the moisture index (rain over what the air could take up), and the means of the warmest
   and the coldest month at sea level. The height of the ground brings the temperatures back at 6.5 K/km, so the tree line (a warmest
   month of 10 degrees, Koppen) and the snow line are where that climate puts them. It is the cover the climate would give: no field,
   town or felling is in it, and the limits of each kind of cover and its reflectance are class figures. ll is lon, lat in radians, z
   metres over the sea, slope 1 less the normal's height, n1 and n2 noise about a half, at a kilometre and at 200 m. */
uniform sampler2D uClim;
uniform float uMonth;
vec3 groundCover(vec2 ll, float z, float slope, float n1, float n2) {
  vec3 c = texture2D(uClim, vec2(fract(ll.x / 6.2831853 + 0.5), 0.5 - ll.y / 3.14159265)).rgb;
  float up = 0.0065 * max(z, 0.0), MI = c.r * c.r * 2.25 * (0.75 + 0.5 * n1);
  float Tw = c.g * 60.0 - 20.0 - up, Tc = c.b * 85.0 - 50.0 - up;
  float warm = smoothstep(18.0, 24.0, Tw), trop = smoothstep(14.0, 19.0, Tc), dry = 1.0 - smoothstep(0.5, 1.15, MI);
  float forest = smoothstep(0.55, 1.05, MI) * smoothstep(8.0, 12.0, Tw + 3.0 * (n2 - 0.5));
  float tree = smoothstep(0.15, 0.85, forest + (n2 - 0.5) * (0.5 + 5.0 * forest * (1.0 - forest)) + 0.5 * (n1 - 0.5));
  vec3 woods = mix(vec3(0.030, 0.042, 0.026), vec3(0.044, 0.064, 0.024), smoothstep(12.0, 18.0, Tw));
  woods = mix(woods, vec3(0.078, 0.082, 0.042), warm * (1.0 - trop) * dry);      // summer-dry: oak scrub, olive
  woods = mix(woods, vec3(0.030, 0.062, 0.018), trop);
  vec3 grass = mix(vec3(0.085, 0.118, 0.040), vec3(0.235, 0.185, 0.098), (1.0 - smoothstep(0.30, 0.95, MI)) * smoothstep(12.0, 22.0, Tw));
  vec3 soil = mix(vec3(0.33, 0.245, 0.155), vec3(0.25, 0.205, 0.155), n2);
  vec3 g = mix(soil, grass, smoothstep(0.06, 0.40, MI + 0.2 * (n2 - 0.5)));
  g = mix(g, vec3(0.105, 0.100, 0.056), 1.0 - smoothstep(6.0, 10.0, Tw));
  g = mix(g, vec3(0.165, 0.150, 0.132), 1.0 - smoothstep(1.5, 5.0, Tw));
  g = mix(g, woods * (0.72 + 0.56 * n2), tree);
  g = mix(g, vec3(0.19, 0.172, 0.15) * (0.8 + 0.4 * n1), smoothstep(0.07, 0.20, slope + 0.06 * (n2 - 0.5)));
  float season = cos((uMonth - 6.7 + (ll.y < 0.0 ? 6.0 : 0.0)) * 0.5235988);
  float snow = max(1.0 - smoothstep(0.0, 3.0, Tw + 2.0 * (n2 - 0.5)),
                   (1.0 - smoothstep(-5.0, 0.0, mix(Tc, Tw, 0.5 + 0.5 * season) + 2.0 * (n2 - 0.5))) * smoothstep(0.15, 0.40, MI) * (1.0 - 0.55 * tree));
  return mix(g, vec3(0.80, 0.83, 0.87), snow * (1.0 - 0.7 * smoothstep(0.14, 0.30, slope)));
}
