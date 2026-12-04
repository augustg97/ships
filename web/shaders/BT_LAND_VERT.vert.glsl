precision highp float;

/* ── THE SHORES OF THE ACTION ─────────────────────────────────────────────────────────────
 * The Action stages a battle at true scale, and at Salamis the battle IS the shore: a strait
 * fourteen hundred metres wide decided the fight, and until this shader the view staged it on
 * open ocean. The ground is a radial disc (the close-up's own trick — vertices dense where the
 * camera lives) displaced by a real DEM patch carried in the battle record: ~30 m per texel,
 * two hundred times finer than the globe's raster, which at 4.9 km per texel does not contain
 * the strait at all.
 *
 * TRUE SCALE, NO LIFT. The globe's near-ground lifts its relief by a stated factor because at
 * chart scale an honest coast vanishes; this view's whole contract is real metres, and from a
 * deck sixteen metres up, a 200 m ridge across a kilometre of water needs no help.
 *
 * The frame is the Action's own: +X is WEST, +Z is NORTH (right-handed with +Y up — the same
 * convention psgFrame and LAND_VERT state, and the reason battle.js had to give up its
 * mirrored left-handed frame the day a real coastline arrived). uDay is the lon/lat of the
 * local origin — fleet 0's anchor for the day — in radians.
 */
varying vec3 vP;
varying vec2 vLL;        /* lon/lat, radians */
varying float vE;        /* true elevation, metres */
varying vec3 vN;         /* r455: the normal of the surface the mesh draws here (see below) */
varying vec2 vDir;       /* r455: how far the ground rises across 180 m here, metres, as a vector (X west, Z north) */

uniform sampler2D uShore;
uniform vec4  uB;        /* patch bounds: lon0, lat0, lon1, lat1 — degrees */
uniform vec2  uDay;      /* lon, lat of the local origin, radians */

#include "BTSHORE.chunk.glsl"

const float BTL_R = 6371000.0;

/* row 0 of each image is its patch's NORTH edge */
float shoreElev(vec2 ll){ return btShoreAt(uShore, uB, ll * 57.29577951); }
/* the drawn height at a world offset (dx west, dz north) from P, clamped as the mesh is */
float drawnAt(vec3 P, float dx, float dz){
  float lat = uDay.y + (P.z + dz) / BTL_R;
  return max(shoreElev(vec2(uDay.x - (P.x + dx) / (BTL_R * max(0.05, cos(lat))), lat)), -3.0);
}

void main(){
  vec3 P = (modelMatrix * vec4(position, 1.0)).xyz;
  float lat = uDay.y + P.z / BTL_R;
  float lon = uDay.x - P.x / (BTL_R * max(0.05, cos(lat)));   /* +X is WEST */
  vLL = vec2(lon, lat);
  /* r396: no lower than 3 m under the sea. A chord from a hill to a -30 m "outside" vertex put the foot of every far
     coast under the water it stands before. vE is the DRAWN height, so it is clamped with it. */
  float e = max(shoreElev(vLL), -3.0);
  vE = e;
  /* r455: THE FACE THE MESH DRAWS. The fragment stage lit and coloured the ground by the raster's gradient at its own plan
     point. On a sea cliff the mesh stands a 130 m wall across one 30 m cell, and the plan point of a pixel on that wall can lie
     on the flat top or the 1 m beach: the wall was painted with grass in wedges and with the beach's shingle in a saw-tooth up
     its foot, and lit by a normal that swung with the raster's staircase, in vertical stripes (r454 action-beachy). This is
     the surface the mesh actually draws: its steepness is the drawn slope across one ring of the disc (shoreDisc spaces them
     max(15 m, 1.25% of range), at length(position.xy) from the camera), and the way it faces is read across three raster
     cells, the scale at which a coast has a direction and the raster's cell steps do not. */
  float s = max(15.0, 0.0125 * length(position.xy)), sL = max(90.0, s);
  vec2 g = vec2(drawnAt(P, s, 0.0) - drawnAt(P, -s, 0.0), drawnAt(P, 0.0, s) - drawnAt(P, 0.0, -s)) / (2.0 * s);
  vec2 gL = vec2(drawnAt(P, sL, 0.0) - drawnAt(P, -sL, 0.0), drawnAt(P, 0.0, sL) - drawnAt(P, 0.0, -sL));
  vec2 dir = length(gL) > 1e-3 ? normalize(gL) : (length(g) > 1e-6 ? normalize(g) : vec2(0.0));
  vN = normalize(vec3(-dir * length(g), 1.0).xzy);   /* (-dh/dX, 1, -dh/dZ) */
  vDir = gL;
  /* the disc already carries the Earth's sagitta in P.y; the land rides on top of it */
  P.y += e;
  vP = P;
  gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
}
