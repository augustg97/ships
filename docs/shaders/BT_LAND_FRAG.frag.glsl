precision highp float;

/* A coast lit by the Action's own sky. The normal is the gradient of the height field the
 * vertex stage actually drew — the LAND_DETAIL rule, held to here even though the detail is
 * all real: differentiate the height, never wobble a normal.
 *
 * ⚠ THE PALETTE IS DATA. The shore block names its ground cover (veg), battle.js resolves
 * the name in SHORE_PALS, and these uniforms carry the set. r84 shipped the Gravelines DEM
 * wearing Attic phrygana and limestone because the palette lived here as constants — one
 * coast's dress hardcoded onto every coast to come.
 *
 * ⚠ ONE ATMOSPHERE. The ground fades by the water's haze to the sky's horizon (ATMO, r401). */
varying vec3 vP;
varying vec2 vLL;
varying float vE;

uniform sampler2D uShore;
uniform vec4  uB;
uniform vec3  uSun;
uniform vec3  uCam;
#include "ATMO.chunk.glsl"
uniform vec3  uVegLo;   /* vegetation, the sparse end of the patchiness   */
uniform vec3  uVegHi;   /* vegetation, the dense end                      */
uniform vec3  uRock;    /* the steep-ground material — limestone, chalk   */
uniform vec3  uShoreC;  /* the waterline band — beach sand, wet shingle   */
uniform vec2  uRockS;   /* slope where rock takes over: smoothstep lo/hi  */
uniform vec3  uBare;    /* bare-summit band: lo m, hi m, strength         */
uniform float uShoreHi; /* the waterline band's upper edge, metres        */

#include "BTSHORE.chunk.glsl"

const float BTL_R = 6371000.0;

float shoreElevF(vec2 ll){ return btShoreAt(uShore, uB, ll * 57.29577951); }

float hashB(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoiseB(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hashB(i), hashB(i + vec2(1,0)), u.x),
             mix(hashB(i + vec2(0,1)), hashB(i + vec2(1,1)), u.x), u.y);
}

void main(){
  /* ── r396: THE RASTER DIVIDES THE PIXELS, as it does in the close-up. The sea and the land are two discs whose rings do
     not match, so beyond 2 km their chords cross wherever low land is within a swell of the sea, and the depth test drew
     streaks of water over Flanders. The sea leaves every pixel whose ground is land (SEA_FRAG, uHasDepth 2); the land
     leaves the rest, but for what its own chord stands over the water there (a headland's front wall). */
  /* r454: the land's mesh rides with the camera (battle.js shoreDisc) and reaches 60 km from it; the ground it draws stops where
     it always has, 42 km from the day's anchor (the world origin), the reach every wide patch is audited to hold. */
  if (dot(vP.xz, vP.xz) > 42000.0 * 42000.0) discard;
  float eF = shoreElevF(vLL);
  if (eF <= 0.0 && vE < 2.0) discard;
  float dist = length(vP - uCam);
  /* r408: A CHORD OVER THE WATER IS A FACE ONLY IF THE VIEW RAY MEETS THE GROUND BEHIND IT. The disc's cells are 4.5 per cent
     of their range across, 400 m at 9 km, and a chord from a dune's vertex to the sea's leans out over the water for a whole
     cell. Kept wherever it stood 2 m up, it drew every far coast as a staircase of cells (r407 wit/hi-ba.jpg). The coast is
     the raster's: follow the ray on from this point across one cell. If it comes down to the sea before it meets ground that
     stands as high as it is, this pixel is water, and the sea draws it. If it meets the ground, this is the coast's face. */
  float face = -1.0;
  if (eF <= 0.0) {
    vec3 R = (vP - uCam) / dist;                             /* vE - vP.y is the Earth's drop here, built into the disc */
    float hz = max(length(R.xz), 1e-4), cell = 30.0 + 0.045 * sqrt(max(0.0, 2.0 * BTL_R * (vE - vP.y)));
    for (int k = 1; k <= 12; k++) {
      float t = cell * float(k) / 12.0 / hz, y = vE + R.y * t;   /* a twelfth of a cell on over the ground; y over the sea */
      if (y <= 0.0) discard;
      vec3 q = R * t;
      float h = shoreElevF(vLL + vec2(-q.x / (BTL_R * max(0.05, cos(vLL.y))), q.z / BTL_R));
      if (h >= y) { face = h; break; }
    }
  }
  /* the stencil follows the ground one pixel covers: the data is ~30 m, so never finer */
  float stepM = max(30.0, dist * 0.02);
  float cl = max(0.05, cos(vLL.y));
  vec2 dE = vec2(stepM / (BTL_R * cl), 0.0);
  vec2 dN = vec2(0.0, stepM / BTL_R);
  float hE = max(shoreElevF(vLL + dE), 0.0), hW = max(shoreElevF(vLL - dE), 0.0);
  float hN = max(shoreElevF(vLL + dN), 0.0), hS = max(shoreElevF(vLL - dN), 0.0);
  /* +X is WEST: d(height)/dX runs against longitude, so the east sample carries the +x sign */
  vec3 nrm = normalize(vec3((hE - hW) / (2.0 * stepM), 1.0, -(hN - hS) / (2.0 * stepM)));

  /* the named palette: vegetation on the gentle ground, the rock material where the slope
     passes its own threshold, a waterline band where the ground meets the sea */
  /* r408: the ground's own height, not the chord's: max(vE, eF) laid the sand band out by cells too */
  float e0 = face > 0.0 ? face : max(eF <= 0.0 ? vE : eF, 0.0);   /* a ray that met neither in a cell keeps the chord's */
  float slope = 1.0 - nrm.y;                       /* 0 flat .. ~1 cliff */
  float foot = dist * dist * 4.0e-4 / max(uCam.y - vP.y, 1.0);   /* r401: the ground one pixel covers along the line of sight */
  float g1 = mix(vnoiseB(vP.xz * 0.011), 0.5, smoothstep(45.0, 150.0, foot));   /* vegetation patchiness, ~90 m */
  float g2 = mix(vnoiseB(vP.xz * 0.09), 0.5, smoothstep(5.0, 18.0, foot));      /* ground grain, ~11 m */
  vec3 veg = mix(uVegLo, uVegHi, g1);
  vec3 col = mix(veg, uRock, smoothstep(uRockS.x, uRockS.y, slope));
  col = mix(col, uRock * 1.06, smoothstep(uBare.x, uBare.y, e0) * uBare.z);
  /* r401: sand is low ground WITH THE SEA BESIDE IT. By height alone the polders, which are lower than the dunes before them,
     were a desert of sand to the horizon. Eight looks, 150 m and 450 m off; a basin the sea does not reach is raised (closeBasins). */
  float by = 0.0;
  for (int i = 0; i < 8; i++) {
    float a = 0.7853982 * float(i), r = mod(float(i), 2.0) < 0.5 ? 150.0 : 450.0;
    by += 1.0 - step(0.0, shoreElevF(vLL + vec2(cos(a) / cl, sin(a)) * r / BTL_R) - 0.001);
  }
  col = mix(uShoreC, col, max(smoothstep(0.8, uShoreHi, e0), 1.0 - smoothstep(0.0, 2.0, by)));
  /* r413: the ground the tide uncovers is sand or mud however far the water has fallen below it. By height above the water the
     band went to grass more than 4 m up, and at low water the Platier d'Oye's flats read as fields (r413 wit/grav-base-vs-final.png). */
  col = mix(col, uShoreC, btTidalAt(uShore, uB, vLL * 57.29577951));
  col *= 0.88 + 0.24 * g2;

  /* underwater ground: wet dark rock, so the seabed seen through a wave trough is not beige */
  col = mix(vec3(0.10, 0.14, 0.13), col, smoothstep(-1.5, 0.8, e0));

  /* lit by the Action's sun and its sky. r404: by the close-up's law (LAND_FRAG): the key's share falls with the sun's height and takes its
     colour, the moon's comes from where the rig has it, and the air between is the sky toward that sun. At the old 48 degrees nothing moves. */
  vec3 L = normalize(uSun), K = normalize(vec3(L.x, max(L.y, 0.06 + 0.04 * moonlit(L.y)), L.z));
  float lam = clamp(dot(nrm, K), 0.0, 1.0) * min(1.0, 0.35 + 1.5 * max(L.y, 0.0));
  col *= 0.46 + 0.72 * lam * mix(sunTint(L.y), vec3(1.0), moonlit(L.y));

  col = pow(mix(pow(col, vec3(2.2)) * atmoBright(uSun), skyLit(0.0, dot(normalize(vP - uCam), L), L) * atmoBright(uSun), haze(dist)), vec3(0.4545));

  gl_FragColor = vec4(col, 1.0);
}
