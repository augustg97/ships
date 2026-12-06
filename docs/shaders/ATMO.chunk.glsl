/* ── ONE HOUR PER FRAME ──────────────────────────────────────────────────────────────────
 * The near field's lights already model night: below a grazing sun the key drops to a
 * moonlit level instead of going under (passage.js). The shaders never got the same model.
 * The sky stayed at noon, the sea kept its daytime body, and the ground went to black on
 * its own schedule — measured on the Ten-ichi-go close-up, where the local sun is 19° under
 * the horizon: a full-day sky over a day-bright sea over a coast multiplied down to 0.10,
 * three different times of day in one frame, and the coast read as a black paper strip.
 *
 * The hour is ONE fact about the frame. Every near-field shader takes its brightness from
 * this term and holds this floor, so a night frame is a moonlit scene everywhere or nowhere.
 * The floor is the light rig's own: hemi 0.55 / 1.55 ≈ 0.35, key 0.30 — the ship holds
 * about a third of her daylight value at night, and now so does everything around her.
 * At day = 1 the factor is identity, so the day side of the planet does not move a pixel.
 */
float atmoDay(vec3 L){ return smoothstep(-0.26, 0.20, normalize(L).y); }
const float ATMO_NIGHT = 0.32;
float atmoBright(vec3 L){ return mix(ATMO_NIGHT, 1.0, atmoDay(L)); }
/* r401: the clear sky at a height (the sine of its elevation), for the dome that is drawn and for the water that reflects it */
vec3 skyClear(float h){ return mix(vec3(0.760, 0.845, 0.930), vec3(0.185, 0.395, 0.740), pow(clamp(h, 0.0, 1.0), 0.42)); }
/* r403: THE SUN'S COLOUR IS ITS PATH THROUGH THE AIR. The air mass at a height (its sine) is Kasten and Young's (1989); SUN_TAU is the
   optical depth of one air mass in red, green and blue (r401's figures, class). sunTint is the colour alone, of luminance 1: how much
   light there is belongs to the rig. It is white from 46 degrees up, where the scene's colours were set. dusk goes out as the sun
   sinks 12 degrees under the horizon. passage.js has the same law for the lamps (sunTint, A-SUNTINT compares them). */
const vec3 SUN_TAU = vec3(0.10, 0.15, 0.24);
float airMass(float h){ return 1.0 / (h + 0.50572 * pow(degrees(asin(h)) + 6.07995, -1.6364)); }
vec3 sunTint(float h){ vec3 T = exp(-SUN_TAU * max(airMass(clamp(h, 0.04, 1.0)) - 1.387, 0.0)); return T / dot(T, vec3(0.2126, 0.7152, 0.0722)); }
float dusk(float h){ return smoothstep(-0.208, 0.0, h); }
/* how far the moon has taken the sun's place as the key light. Until r403 the sun was put out in one step at 3.4 degrees. */
float moonlit(float h){ return 1.0 - smoothstep(-0.02, 0.06, h); }
/* the sky with that sun in it: the low sky is lit by the reddened beam, most of all under the sun, and the sky overhead by the blue */
vec3 skyLit(float h, float cosA, vec3 L){
  float low = 1.0 - pow(clamp(h, 0.0, 1.0), 0.42), toward = 0.5 + 0.5 * cosA;
  return skyClear(h) * mix(vec3(1.0), sunTint(L.y), low * (0.18 + 0.62 * toward * toward) * dusk(L.y));
}
/* and the air between the eye and the thing: 38 km of it keeps a third. What it puts in the way is the light of the sky at the
   horizon, on the water, on the near land and on the Action's shore. Until r401 that was a colour half as bright as the sky's
   horizon, so the far sea ended in a dark band under it, and the Action's shore and spars had another haze of 2.4 km. */
float haze(float dist){ return 1.0 - exp(-dist / 38000.0); }
/* r463: THE LIGHT ON THE WATER BY THE HOUR (the Action's since r463, the close-up Sea's since r464). What the water sends back from under its surface, and its white water, are
   lit by the sky and the sun. The sky's share is 0.38 of the light at 48 degrees (SEA_FRAG's sunless, LIGHT's sky against its sun)
   and it stays at 0.38 at every hour, because the sky the surface reflects is drawn the same at every hour. The sun's share, 0.62
   at 48 degrees, goes as its cosine on level water (btLevelLam, by BT_LAND_FRAG's law for the ground) and takes its colour, or the
   moon's white once the moon is the key. vis is the ship's shadow. At 48 degrees it is mix(0.38, 1, vis), as before r463. */
float btLevelLam(vec3 L){ vec3 K = normalize(vec3(L.x, max(L.y, 0.06 + 0.04 * moonlit(L.y)), L.z)); return K.y * min(1.0, 0.35 + 1.5 * max(L.y, 0.0)); }
vec3 btWaterLit(vec3 L, float vis){ vec3 Ln = normalize(L); return vec3(0.38) + 0.62 * vis * btLevelLam(Ln) / 0.7431 * mix(sunTint(Ln.y), vec3(1.0), moonlit(Ln.y)); }
/* r465: THE LIGHT ON THE GROUND BY THE HOUR. The ground is lit by the law the water (btWaterLit) and the ships (LIGHT's SKY_K
   against SUN_K) are lit by. On level ground the sky gives ATMO_SKY of the light at 48 degrees, 0.38, and it gives the same amount
   at every hour, because the sky over the ground is drawn the same at every hour; a slope sees the share of the dome above its
   face (0.5 + 0.5 n.y). The sun gives the rest, 0.62 at 48 degrees, by the cosine of its face to the key, in the key's colour.
   The sum is in linear light, and level ground at 48 degrees is 1. Until r465 the Action's ground was lit as (0.46 + 0.72 lam)
   squared through the gamma, a sky share of 0.18, and the close-up's as 0.80 lam + 0.26 sky, a share of 0.30. So at five in the
   morning the Action's level ground had a fifth of its noon light while the sea beside it kept 0.38 of its own and the ships 0.40,
   and the coast read as a dark strip between a lit sea and a lit hull. */
const float ATMO_SKY = 0.38;
float groundLam(vec3 N, vec3 L){ vec3 K = normalize(vec3(L.x, max(L.y, 0.06 + 0.04 * moonlit(L.y)), L.z)); return clamp(dot(N, K), 0.0, 1.0) * min(1.0, 0.35 + 1.5 * max(L.y, 0.0)); }
vec3 groundLit(vec3 N, vec3 L){ vec3 Ln = normalize(L); return vec3(ATMO_SKY * (0.5 + 0.5 * N.y)) + (1.0 - ATMO_SKY) * groundLam(N, Ln) / 0.7431 * mix(sunTint(Ln.y), vec3(1.0), moonlit(Ln.y)); }
/* r406: the colour of the close-up's flat-ground light (LAND_FRAG's beam and sky) at a sun height h (its sine), over the same light under a white sun */
vec3 groundSunC(float h){
  float m = moonlit(h);
  float D = 0.704 * max(h, 0.06 + 0.04 * m) * min(1.0, 0.35 + 1.5 * max(h, 0.0));
  vec3 W = D * vec3(1.06, 1.0, 0.90), A = 0.334 * vec3(0.80, 0.96, 1.22);
  return (W * mix(sunTint(h), vec3(1.0), m) + A) / (W + A);
}
