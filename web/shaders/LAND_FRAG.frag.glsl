precision highp float;

/* The normal comes from the elevation field's own gradient, in metres, which is what gives a ridge its light and dark side. */
varying vec3 vP;
varying vec2 vLL;
varying float vAmpS;
varying float vH;
uniform float uLandLift;

#include "LAND_DETAIL.chunk.glsl"
#include "ATMO.chunk.glsl"

uniform sampler2D uDepth;
uniform vec2  uAnchor;
uniform float uSeaLevel;
uniform vec3  uSun;
uniform vec3  uCam;

const float LAND_R_EARTH = 6371000.0;
const float LAND_ELEV_MIN = -11000.0;
const float LAND_ELEV_SPAN = 20000.0;

#include "RASTER.chunk.glsl"
#include "GROUND.chunk.glsl"
/* noise over the ground itself, in metres, so that it stays where it is as the ship moves; the lattice is kept small enough for its
   hash, and w, the metres of ground a pixel covers, takes it to its mean before a pixel is as wide as it is */
float gHash(vec2 p) { p = mod(p, 1021.0); return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float gNoise(vec2 m, float L, float w) {
  float k = 1.0 - smoothstep(0.35 * L, 0.9 * L, w);
  if (k <= 0.0) return 0.5;
  vec2 p = m / L, i = floor(p), f = p - i, u = f * f * (3.0 - 2.0 * f);
  return mix(0.5, mix(mix(gHash(i), gHash(i + vec2(1, 0)), u.x), mix(gHash(i + vec2(0, 1)), gHash(i + vec2(1, 1)), u.x), u.y), k);
}

/* ⚠ THE HILLSHADE DIFFERENTIATES A HEIGHT FIELD, NEVER A WOBBLED NORMAL — that is the rule
   round 12 paid for three times. Within 9 km field and mesh are the same thing. Beyond, the
   rings grow past what a 3 km octave needs and the GEOMETRY has to let the detail go — but
   the shading keeps it, exactly as the sea keeps sub-vertex ripple as normal detail: still
   the gradient of a real height field (raster plus detail at the vertex's own amplitude,
   lifted by the same factor), just finer than the mesh under it can carry. Before this
   split, every coast past 34 km — which is most coasts seen from a deck — shaded the bare
   4.9 km raster and rendered as a smooth featureless ramp. */
/* r402: the raster's part from its own gradient, the detail's by difference, and gullies under the detail's own finest ridge */
float elevNear(vec2 m, vec2 d, vec3 e, float w) {
  vec2 q = m + d;
  float h = ldLand(max(e.x + dot(e.yz, d), 0.01), vAmpS, q);
  float k = min(vAmpS, 1.4 * max(e.x, 0.0));
  for (int i = 0; i < 2; i++) {
    float L = i == 0 ? 310.0 : 131.0;
    h += k * (i == 0 ? 0.16 : 0.07) * (1.0 - 2.0 * abs(gNoise(q.yx + q * 0.3, L, w) - 0.5));
  }
  return h;
}

void main(){
  /* A pixel is ground where the triangle that covers it stands over the water (vH) or where the map says land. Only where both say
     water does the sea, which leaves every pixel the map calls land, own it: nothing is left to the paper behind. */
  vec4 eR = rasterElev(vLL);
  float eF = eR.x;
  if (vH <= 0.0 && eF <= 0.0) discard;       // the sea patch owns this pixel

  float dist = length(vP - uCam);
  /* the metres of ground one pixel covers, along the line of sight; the stencil is as fine as that and no finer than the gullies */
  vec3 toE = (uCam - vP) / dist;
  float w = dist * 6.8e-4 / max(abs(toE.y), 0.06);
  float stepM = max(22.0, w * 0.5);
  float cl = max(0.05, cos(vLL.y));
  vec2 m = vec2(vLL.x * cl, vLL.y) * LAND_R_EARTH;
  /* texels to metres: the map is 2 pi R cos(lat) round and pi R high */
  vec3 e3 = vec3(eF, eR.y / (6.2831853 * LAND_R_EARTH * cl * uTexel), -eR.z / (6.2831853 * LAND_R_EARTH * uTexel));
  float gE = elevNear(m, vec2(stepM, 0.0), e3, w) - elevNear(m, vec2(-stepM, 0.0), e3, w);
  float gN = elevNear(m, vec2(0.0, stepM), e3, w) - elevNear(m, vec2(0.0, -stepM), e3, w);
  /* +X is WEST, so the east gradient carries its own sign; until r402 it had the other, and a ridge was lit on its far side */
  vec3 real = normalize(vec3(gE / (2.0 * stepM), 1.0, -gN / (2.0 * stepM)));
  vec3 nrm = normalize(vec3(real.x * uLandLift, real.y, real.z * uLandLift));

  /* ── r402: WHAT THE GROUND IS. Cover by the climate (GROUND), in patches at a kilometre, 200 m and 30 m; crowns at 9 m. The strip
     beside the sea is sand where the ground is low and flat, and rock where it is steep. All of it is reflectance. */
  float n1 = 0.5 - 0.55 * ldDetail(m / 3000.0) + 0.4 * (gNoise(m, 470.0, w) - 0.5),   // the hollows hold the water
         n2 = 0.5 * gNoise(m, 190.0, w) + 0.5 * gNoise(m, 67.0, w);
  float n3 = gNoise(m, 29.0, w), n4 = gNoise(m, 9.0, w), slope = 1.0 - real.y;
  vec3 col = groundCover(vLL, eF, slope, n1, 0.7 * n2 + 0.3 * n3);
  float gr = length(e3.yz), low = 1.0 - smoothstep(0.004, 0.028, gr);
  vec3 sand = mix(vec3(0.40, 0.34, 0.25), vec3(0.15, 0.135, 0.115), 1.0 - smoothstep(0.0, 0.5, eF)) * (0.92 + 0.16 * n3);
  vec3 rock = vec3(0.175, 0.16, 0.14) * (0.5 + n2) * mix(0.5, 1.0, smoothstep(0.0, 3.0, eF));
  col = mix(col, rock, (1.0 - low) * (1.0 - smoothstep(0.4, 1.0, eF / (3.0 + 260.0 * gr * n2))));
  col = mix(col, sand, low * (1.0 - smoothstep(1.4, 2.6, eF + 1.2 * (n2 - 0.5))));
  col *= 0.74 + 0.28 * n3 + 0.24 * n4;

  /* ── r402: LIT BY THE SCENE'S SUN, as the ship and the water are. The sun's share falls with the height it stands at, and at night the
     moon's light comes from where the rig has it (psgDescent). It had been a fixed key from the south-west by day and by night,
     with a tone curve of its own on top. */
  vec3 L = normalize(uSun), K = normalize(vec3(L.x, max(L.y, 0.06 + 0.04 * moonlit(L.y)), L.z));
  float lam = max(dot(nrm, K), 0.0) * min(1.0, 0.35 + 1.5 * max(L.y, 0.0));
  /* r465: the sky's share on level ground at 48 degrees is ATMO_SKY (0.38), as on the water, the ships and the Action's ground, and the
     total there is unchanged at 0.844 in green: 0.704 x 0.7431 + 0.334 x 0.96. Until r465 it was 0.80 and 0.26, a share of 0.30. */
  col *= 0.704 * lam * vec3(1.06, 1.0, 0.90) * mix(sunTint(L.y), vec3(1.0), moonlit(L.y)) + 0.334 * (0.5 + 0.5 * nrm.y) * vec3(0.80, 0.96, 1.22);

  /* ── ⚠ ONE ATMOSPHERE, OR THE HORIZON CAN NEVER JOIN ────────────────────────────────
     The ground hazed toward a pale blue-grey over 90 km while the water beside it hazed toward
     a dark blue over a distance derived from the SHIP'S LENGTH — so the sea went flat and dark
     within a kilometre of the hull while a coast thirty kilometres off stayed bright, and the
     two met along a hard line. Nothing else in the close-up broke the sense of one world as
     completely. Both surfaces now extinguish over the same 38 km toward the same colour, which
     is the sky's own near-horizon value — and the hour arrives afterwards, as the one factor
     the sky and the sea also apply, so a night coast is a moonlit coast against a moonlit
     sky rather than a black strip under a noon one. See ATMO.chunk.glsl. */
  col = pow(mix(col * atmoBright(uSun), skyLit(0.0, dot(normalize(vP - uCam), L), L) * atmoBright(uSun), haze(dist)), vec3(0.4545));

  gl_FragColor = vec4(col, 1.0);
}
