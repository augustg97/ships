precision highp float;
varying vec3 vP; varying vec2 vUv;
varying float vFetch;   // r460: log2 of the open water upwind (SEA_VERT seaFetchAt)
#include "WAVE_MESH.chunk.glsl"
uniform vec4 uWave[8];        /* the same table the mesh was displaced by */
uniform vec2 uDrift;         /* the ground under the patch, see SEA_VERT: a breaker stays where it broke */
varying vec2 vRest;          /* pre-Gerstner ground position — see SEA_VERT */
uniform vec3 uSun, uCam; uniform float uTime, uWind, uScale;
/* ── ⚠ HOW FAR THE FINE RIPPLE IS STILL WORTH DRAWING ─────────────────────────────────────
   This used to be uScale, which is the EYE HEIGHT — so from a deck the close-up's ripple
   vanished two hundred metres from the hull while the Shipwright, which hard-codes uScale at
   150, kept it to seven hundred and fifty. Same shader, same wave table, two different oceans,
   and the Sea's was the worse one.
   Whether a ripple is worth drawing is a question about PIXELS, not about altitude: it stops
   being visible where its wavelength falls below one pixel, which is lambda x screenHeight /
   (2 tan(fov/2)) away. Computed in JS and handed in, so every view that draws water gets the
   same law and they cannot diverge again. */
uniform float uRip;

#include "ATMO.chunk.glsl"

/* ── ⚠ THE NEAR-FIELD OCEAN WAS PAINTING OVER THE LAND ────────────────────────────────────
   This surface is drawn after a depth clear, so it covers everything behind it — and it is a
   260 km disc. Following a carrack eleven kilometres off the Spanish coast, the coast was
   simply not there: an empty horizon in the Gulf of Cádiz, because the water is opaque and
   knows nothing about where it ends.

   Water ends at the shore. The patch now samples the SAME elevation field the globe draws
   from, converts each fragment's local metres back to a longitude and latitude, and discards
   itself over land — so the globe's own terrain shows through from behind, in the same frame,
   at whatever resolution the backdrop has. Nothing is drawn twice and nothing is faked: the
   coastline in the near field IS the coastline on the map, because it is the same number.

   uShore fades the last stretch to nothing rather than cutting it, so a beach reads as a beach
   instead of as a polygon edge. */
/* ── THE SHIPS' OWN WATER ────────────────────────────────────────────────────────────────
   A hull moving through water leaves three things, and they are three different phenomena:
     * the BOW WAVE, thrown up and outward where the stem parts the water;
     * the KELVIN ARMS, a pair of crests at 19.47 degrees either side of the track — an angle
       that is the same for every displacement hull at every speed, because it falls out of
       the dispersion of deep-water waves and not out of the ship;
     * the TURBULENT WAKE, a band of aerated water astern, widening and dying over some ten
       ship-lengths, which is the one you can see from a long way off.
   ⚠ AND EVERY HULL UNDER WAY MAKES THEM, NOT ONLY THE ONE BEING LOOKED AT. Until r112 the
   uniforms carried ONE ship, so the treasure fleet's two consorts and every mate in the
   patch glided on unmarked water — three hulls in company, one wake between them. The
   sources are an array now: uWakePose[i] is (x, z, dir.x, dir.z) on this patch in metres,
   uWakeBody[i] is (loa, beam, knots, unused), uWakeN how many slots are live. The subject
   fills slot 0; JS fills the rest nearest-first. With no way on there is no wake — the
   terms all scale off speed — and with uWakeN at 0 (Shipwright, Action, yard, an empty
   sea) the loop never runs, so water without ships costs what it always cost. */
#ifndef WAKES
#define WAKES 6                /* r398: the Action defines more: a fleet is forty hulls and each of them makes a wake */
#endif
const int MAX_WAKES = WAKES;
#ifdef WAKE_HUB
uniform vec3 uWakeHub;         // the grid's corner and one over its breadth
uniform sampler2D uWakeGrid;   // 64 cells square, the four hulls whose wakes can reach each (index + 1)
uniform sampler2D uWakeTab;    // a column to a hull: her pose, her body
#endif
uniform vec4 uWakePose[MAX_WAKES];
uniform vec4 uWakeBody[MAX_WAKES];
uniform int  uWakeN;

#include "SHADOW.chunk.glsl"
uniform vec4 uShoreB;          // r396: uHasDepth 2: uDepth is the Action's own patch, and these its bounds (lon0, lat0, lon1, lat1), degrees
uniform sampler2D uDepth;      // the globe's elevation field — RG is 16-bit elevation
uniform vec2  uAnchor;         // lon, lat of the patch's origin, RADIANS
uniform float uSeaLevel;       // metres relative to today, for deep time
uniform float uHasDepth;       // 0 in the Shipwright, where there is no globe behind the water
#ifdef BT_TIDE
#ifdef BT_TIDE
uniform sampler2D uStream;     // r422: R the stream's rate over the day's, over 4; GB its direction (battle.js btStreamField)
uniform vec4 uStreamB;         // its corner (x, z), its span, and the day's rate in m/s; span 0 where there is no field
uniform vec2 uStreamTo;        // the day's set, a unit vector in local metres: the axis the race's patterns run along
#endif
uniform vec4 uFire[8];         // r417: the Action's fireships: the centre of each one's flames, and w 1 where she burns
#endif

#include "RASTER.chunk.glsl"
#include "CAPS.chunk.glsl"
#include "BTSHORE.chunk.glsl"
const float SEA_R_EARTH = 6371000.0;
const float SEA_ELEV_MIN = -11000.0;
const float SEA_ELEV_SPAN = 20000.0;

/* local metres in the (west, up, north) frame -> the globe's equirectangular uv */
vec2 seaUV(vec3 p, out float coslat){
  float lat = uAnchor.y + p.z / SEA_R_EARTH;
  coslat = max(0.05, cos(lat));
  float lon = uAnchor.x - p.x / (SEA_R_EARTH * coslat);   // +X is WEST, so longitude decreases
  return vec2(lon / 6.2831853 + 0.5, 0.5 - lat / 3.14159265);
}
float seaElevAt(vec3 p){
  float cl;
  vec2 uv = seaUV(p, cl);
  if (uHasDepth > 1.5) {
    return btShoreAt(uDepth, uShoreB, vec2((uv.x - 0.5) * 360.0, (0.5 - uv.y) * 180.0)) - uSeaLevel;   // r407: the fine patch inside the wide one
  }
  else return rasterElev(vec2(uv.x - 0.5, 0.5 - uv.y) * vec2(6.2831853, 3.14159265)).x;   // r402: the surface the land is built on
  vec3 t = texture2D(uDepth, fract(uv)).rgb;
  return (t.r * 65280.0 + t.g * 255.0) / 65535.0 * SEA_ELEV_SPAN + SEA_ELEV_MIN - uSeaLevel;
}
/* r456: land or water at p, by the Action's coast field where it has one (BTSHORE btLandAt); the height's sign elsewhere */
float seaLandAt(vec3 p){
  float e = seaElevAt(p);
  if (uHasDepth < 1.5) return e;
  float cl;
  vec2 uv = seaUV(p, cl);
  return btLandAt(uDepth, uShoreB, vec2((uv.x - 0.5) * 360.0, (0.5 - uv.y) * 180.0), e);
}
#ifdef BT_TIDE
/* r462: THE BED UNDER SHALLOW WATER. Until r462 the water's colour took no account of how deep it was, so the Fleet, a lagoon 2 m
   deep, was drawn as the same dark body as the open Channel. The fine patch floors every water cell at -8 m (osm-coast-cut.py,
   r435): a cell at the floor says only that the water is deeper than the patch knows, and is read here as BT_DEEP, where no bed
   shows. The cells above the floor carry a depth: the intertidal ground under the day's tide (--flats) and the water the cut's
   bridge joins (--joined-depth, a stated 2 m). Each of the four cells round the point gives its depth; a land cell has none of
   its own and takes the deepest of the water cells beside it, so a coast does not shoal toward its land cells, and the four are
   interpolated. Outside the fine patch, and fading across its 1.5 km hand-over to the wide one, the water is BT_DEEP. */
uniform vec2 uShoreTx;   // the fine patch's size in cells; 0 where the Action has no patch
uniform vec3 uBedC;      // the bed's colour under water: the coast's shore colour, wetted (battle.js)
uniform vec3 uMudC;      // r466: the bed of the joined water, wet mud (battle.js, shore.bed.sediment)
const float BT_DEEP = 60.0;
/* r466: THE JOINED WATER'S BED IS MUD. Until r466 the bed under every shallow cell was the coast's shore sand, wetted, so the
   Fleet's floor was drawn as the same pale sand as the open beach at Gravelines. The two kinds of shallow cell the fine patch holds
   are different ground. The intertidal cells (B channel set, --flats) are the beach OpenStreetMap maps seaward of the coastline:
   sand, worked by the waves at every tide. The cells with no tide mark are the water the cut's bridge joined behind a mouth one or
   two cells wide (shore.bed.cells counts them, and A-SHORES holds the patch to that count): a lagoon or a creek, closed to the sea's
   waves from every bearing. Waves and currents too weak to keep fine grains moving let them settle (Hjulstrom's curve: silt and
   clay settle out of still water and stay down), so sheltered water floors in mud. The Fleet's bed is soft organic mud (UK Marine
   SACs project, the Fleet lagoon), as are the creeks of Cornwall, Devon and the Isle of Wight, and Myeongnyang's coast is tidal mud
   flat. A cell gives (depth, mud); a land cell has no bed of its own and takes the deepest water beside it and the mud of any. */
/* r481: THE BED BEYOND THE FLAT. A floor cell read as BT_DEEP put the bed 60 m down one cell beyond the flat's last cell, a metre
   down, so the pale water over the Gravelines flats ended in the cells' 30 m staircase (r480 wit/oye-ab3.png). Where the patch's
   flats field carries a bed (its B byte, Research/coast-field.py --bed: EMODnet's DTM moved to mean level by SHOM's niveau moyen,
   8 to the metre, held at or below MLWS) the floor cell takes that depth under the day's tide, as the flat's own cells do, so the
   bed falls away from the flat's edge along the shoreface and the edge of the pale water follows the depth. ?bd=0 clears it. */
vec2 btCellBed(vec2 uv){
  vec3 t = texture2D(uDepth, uv).rgb;
  float h = btDec(t) - BT_TIDE_OF(t) - uSeaLevel;
  if (h > 0.0) return vec2(-1.0, 0.0);       // land
  if (h < -7.4) {
    float bb = uHasFlatF > 0.5 ? floor(texture2D(uFlatF, uv).b * 255.0 + 0.5) : 0.0;
    if (bb < 0.5) return vec2(BT_DEEP, 0.0);
    return vec2(max(bb / 8.0 + uTide + uSeaLevel, 0.05), 0.0);   // the water over the bed at the day's tide, never dry
  }
  return vec2(-h, t.b < 0.5 ? 1.0 : 0.0);    // above the floor: intertidal (B set) or joined
}
vec2 btBedDepth(vec2 d){
  if (uShoreTx.x < 1.0) return vec2(BT_DEEP, 0.0);
  vec2 q = (d - uShoreB.xy) / (uShoreB.zw - uShoreB.xy);
  if (q.x <= 0.0 || q.x >= 1.0 || q.y <= 0.0 || q.y >= 1.0) return vec2(BT_DEEP, 0.0);
  vec2 p = vec2(q.x, 1.0 - q.y) * uShoreTx - 0.5, i = floor(p), f = p - i;
  vec2 a = btCellBed((i + vec2(0.5, 0.5)) / uShoreTx), b = btCellBed((i + vec2(1.5, 0.5)) / uShoreTx);
  vec2 c = btCellBed((i + vec2(0.5, 1.5)) / uShoreTx), e = btCellBed((i + vec2(1.5, 1.5)) / uShoreTx);
  float w = max(max(a.x, b.x), max(c.x, e.x)), mu = max(max(a.y, b.y), max(c.y, e.y));
  if (w < 0.0) return vec2(0.0, 0.0);        // drawn as water among four land cells: the water's edge
  a = a.x < 0.0 ? vec2(w, mu) : a; b = b.x < 0.0 ? vec2(w, mu) : b; c = c.x < 0.0 ? vec2(w, mu) : c; e = e.x < 0.0 ? vec2(w, mu) : e;
  vec2 z = mix(mix(a, b, f.x), mix(c, e, f.x), f.y);
  if (uBW.z > uBW.x) {
    vec2 m = min(d - uShoreB.xy, uShoreB.zw - d) * vec2(111195.0 * cos(d.y * 0.01745329), 111195.0);
    z.x = mix(BT_DEEP, z.x, smoothstep(0.0, 1500.0, min(m.x, m.y)));
  }
  return z;
}
/* What comes back from the bed through z metres of water, over what the water's own body sends back. The light goes down to the
   bed and back up along the view ray refracted into the water (n 1.34), and each colour is lost at its own rate: K is coastal
   water's diffuse attenuation, red lost fastest, blue faster than green (coastal water's dissolved organic matter takes the blue;
   Jerlov's coastal types 3 to 5 give 0.1-0.3 per metre in the green). uBedC is a linear albedo, and the bed is lit as the water's
   body is, by litW below (the hour's sun since r463). r462 first lit the bed by the hour's sun under a body that was lit for 48
   degrees, and that made the Fleet darker than the open Channel at five in the morning (r462 wit/flh-ab-small.png). */
vec3 btBedShow(vec3 body, vec2 bed, vec3 V){
  float z = bed.x;
  if (z >= BT_DEEP) return body;
  float cv = sqrt(max(1.0 - (1.0 - V.y * V.y) / 1.7956, 0.05));
  vec3 T = exp(-vec3(0.42, 0.16, 0.20) * z * (1.0 + 1.0 / cv));
  return mix(body, mix(uBedC, uMudC, bed.y), T);
}
#endif
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); vec2 u=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y); }
float fbm(vec2 p){ float v=0.0,a=0.5; for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.07; a*=0.5;} return v; }

/* ── ONE SHIP'S WAKE, from her pose and body — called once per live source ───────────────
   rel is the fragment relative to her position, dir her heading. The physics is r111's:
   both wave families drawn from the stationary-phase solution of the deep-water dispersion,
   the turbulent band from the stern, the bow wave a horseshoe hugging the stem, every
   feature fading by the PIXEL law through uRip. The three early returns are conservative
   bounds — outside them every term below is analytically zero — so a source whose wake
   cannot touch this fragment costs a few dot products, which is what lets six of these run
   per fragment without the water noticing. */
float shipWake(vec2 rel, vec2 dir, float loa, float beamB, float kn, float dist, float drift, vec2 hv, float fr, float px, inout vec2 slope, inout float lost, inout float air){
  if (kn < 0.15 || loa < 0.5) return 0.0;
  float along  = dot(rel, -dir);                    /* positive ASTERN of her */
  float spd    = clamp(kn / 16.0, 0.25, 1.5);
  /* ⚠ TEN SHIP-LENGTHS OF FULL-STRENGTH ARM READS AS SEARCHLIGHTS, NOT AS WATER. The first
     version ran the Kelvin arms at 0.62 over 980 m at a constant width, which on screen is a
     pair of long straight bright lines converging on the hull — the eye calls that light, not
     wake. A real wake is broadest and brightest in the first two lengths and is essentially
     texture by ten. Shorter, wider with distance, and much weaker in the arms than in the
     turbulent band, which is the part you actually see from a ship. */
  float len    = loa * 6.0 * spd;
  float halfL  = loa * 0.5;
  /* astern of the wake's end, or ahead of the bow crest's own reach: nothing */
  if (along >= len || along <= -halfL - beamB * 0.4) return 0.0;
  float across = abs(dot(rel, vec2(-dir.y, dir.x)));
  float aStem  = along + halfL;                     /* positive abaft the STEM */
  /* outside the widest thing the wedge can hold at this aStem: nothing */
  if (across >= aStem * 0.3536 + beamB * 1.7) return 0.0;
  /* ⚠ TWO DIFFERENT PHYSICS, AND THEY DO NOT SCALE THE SAME WAY WITH SPEED. Wave-making —
     the Kelvin arms and the transverse crests — is governed by Froude number and really is
     almost nothing at low speed: the treasure ship at 4.3 kn over 70 m sits at Fr = 0.08 and
     makes hardly any wave at all, which is correct and should stay correct. But the WHITE
     WATER is not wave-making. It is the boundary layer stripping off the hull and crests
     breaking against a moving obstacle, and a hull under way makes that at any speed she is
     actually moving. Scaling both by the same factor left a 70 m ship crossing an ocean with
     no visible disturbance at all — physically defensible for the waves, wrong for the foam,
     and illegible either way, which rule 0 does not allow. */
  float churnSpd = clamp(kn / 16.0, 0.55, 1.3);
  float fade   = clamp(1.0 - along / len, 0.0, 1.0);
  float w = 0.0;

  /* ⚠ THE STRAIGHT LINES WERE step(), AND THEN THEY WERE THE PATTERN ITSELF. The r44
     rewrite replaced every step() with a smoothstep and the razor EDGES went; r111 looked
     at the result from above (wake_capture.py, a bearing the URL cannot address) and found
     the next class down: the transverse crests were drawn as cos(2*pi*along/lambda) — a
     ladder of perfectly straight rungs — and the arms as two solid ropes, constant along
     three kilometres. Nothing in a real wake is straight-and-solid: the crests CURVE,
     because the phase of a Kelvin wake is not linear in along, and the arms are FEATHERS —
     short oblique divergent-wave crests strung along the cusp line — not lines.

     Both come out of one piece of physics, so both are drawn from it. At a point m =
     across/aStem inside the wedge, stationary phase picks the wave direction theta that
     contributes: tan(theta) = (1 -/+ sqrt(1 - 8 m^2)) / (4 m) — the '-' root is the
     transverse family, the '+' root the divergent. r400: the phase those are the roots of is
     k0 * aStem * sec(theta) * (1 - m tan(theta)), k0 = g/V^2: 1.00 on the track and 0.92 at
     the cusp, so a transverse crest lies 9 per cent farther astern at its ends. Until r400 the
     sign before m was a plus, which made it 1.53 and bent every crest forward. The
     discriminant reaches zero at m = 1/(2*sqrt(2)), the 19.47-degree wedge.

     AND THE WEDGE SPRINGS FROM THE STEM. The arms used to start a quarter-length abaft
     amidships; the wave pattern of a moving hull starts where the hull starts. aStem is
     distance abaft the STEM; the turbulent band alone keeps the stern for its origin.

     AND THE BOW WAVE WAS A DISC. smoothstep(len*0.55, 0, dStem) is a radial glow half a
     ship-length in radius centred on the stem — on the container ship a 220 m white blob
     ahead of her, read from any height as a searchlight pointed at the water. A bow wave
     is a CREST: it hugs the stem at about half a beam and is gone within one. Drawn now
     as an annulus at that radius, gated so it cannot spill more than a fraction of a
     beam ahead of the hull. */
  float soft   = beamB * 0.45;                      /* the softening width, her own beam */

  /* ── HOW FAR EACH FEATURE IS STILL WORTH DRAWING ──────────────────────────────────
     The old fade was 1 - smoothstep(uScale*2, uScale*9, dist), and uScale is the EYE
     HEIGHT: from a deck the whole wake of a 400 m ship vanished nine hundred metres out
     while the ship herself stayed crisp at fourteen hundred — the same eye-height fallacy
     the ripple paid for at the top of this file, in the same shader. Visibility is a
     question about PIXELS: a feature s metres across holds until its size falls under a
     pixel, and uRip already encodes that law for a 2 m wavelength, so the reach of s is
     uRip * s / 2. Each feature fades by its own size; the broad band needs no fade at
     all, because a sixty-metre white road really is visible for tens of kilometres and
     the shared haze at the bottom of main() already owns the far field. */

  /* ── 1. THE TURBULENT BAND, from the stern aft ────────────────────────────────────
     White water that the hull has actually broken: aerated, chaotic, and the brightest
     thing in a wake close to. It begins at the stern, widens astern, and decays. Its
     churn texture is ~16 m grain, so beyond that grain's pixel reach the band keeps its
     MEAN rather than sparkling sub-pixel noise. */
  float aft    = along - halfL;                     /* positive ABAFT the stern */
  /* r400: what the screws and the hull have broken is foam for some seconds and water full of fine bubbles for minutes. So the
     band is two things: foam in patches, whose share of the surface falls by half in every 25 s of her way, and under it pale
     water (air) that lasts the length of the wake and is smoother than the sea beside it. Its edge is as ragged as the
     turbulence that made it. Until r400 it was one strip of grey between two ruled lines. (25 s and the colour are class figures.) */
  float halfW  = beamB * (0.42 + 0.9 * sqrt(clamp(aft / len, 0.0, 1.0)));
  if (aft > -soft * 2.0 && across < halfW * 1.8) {
    float lat  = dot(rel, vec2(-dir.y, dir.x));
    float sz   = beamB * 0.22, s1 = 1.0 - smoothstep(0.3, 1.2, fr / sz), s2 = 1.0 - smoothstep(0.3, 1.2, 4.0 * fr / sz);
    float big  = s1 > 0.0 ? mix(0.5, fbm(vec2(aft / (sz * 5.0), lat / (sz * 1.6))), s1) : 0.5;
    float fine = s2 > 0.0 ? mix(0.5, fbm(vec2(aft / (sz * 1.1) + 7.3, lat / (sz * 0.5))), s2) : 0.5;
    float edge = across / (halfW * (0.55 + 0.9 * big));
    float body = smoothstep(-soft, soft, aft) * smoothstep(1.05, 0.55, edge) * smoothstep(0.0, 0.5, fade);
    float age  = max(aft, 0.0) / max(kn * 0.5144, 0.3);
    float cover = min(0.80, clamp(kn / 17.0, 0.14, 1.15) * (0.15 + 0.65 * exp(-age / 36.0)) * (0.35 + 0.65 * fade));
    float grain = mix(cover, smoothstep(1.0 - cover - 0.26, 1.0 - cover + 0.26, 0.5 + ((0.55 * big + 0.45 * fine) - 0.5) * 2.6), s1);
    air = max(air, body * (0.30 + 0.45 * big) * min(1.0, churnSpd));
    w  += body * grain * 0.85;
  }

  /* ── 2-3. THE KELVIN WAVES ─────────────────────────────────────────────────────────
     r400: THEY ARE SLOPES OF THE WATER, and light finds them as it finds the swell's. Until r400 they were white paint on a flat sea.
     The height is Michell's for a wedge bow (1898; Tuck's form): the free-wave amplitude is (2/pi) tan(aE)/k0 times
     1 - exp(-k0 T sec^2), the same in every direction, and stationary phase makes of it a sqrt(2 pi / |psi''|), with
     psi'' = k0 x sec^3 (1 - 2t^2)/(1 + 2t^2). At the cusp the two families are one and the height is Airy's, which is
     the ceiling here; outside it the height falls as Airy's function does. aE, the half angle of entrance, is
     1.67 B/L and T is 0.4 B (class figures). A wave is never steeper than Michell's 0.44, and what would be is broken water.
     Each family fades as its own length, along its own direction, comes down to the pixel's; what is lost is kept as
     roughness, as the swell's is. */
  float V      = kn * 0.5144;                       /* knots to metres per second */
  float k0     = 9.81 / (V * V);
  float xs     = max(aStem, 1.57 / k0);             /* a quarter of a wave abaft the stem */
  float m      = across / xs;
  float mc     = min(m, 0.35355);
  float disc   = sqrt(max(0.0, 1.0 - 8.0 * mc * mc));
  float kx     = k0 * xs;
  float z      = 1.961 * pow(kx, 0.66667) * max(0.0, m - 0.35355);
  float reach  = smoothstep(0.0, 0.55, fade) * exp(-0.77 * z - 0.195 * z * z) * smoothstep(0.0, 0.8 / k0 + beamB * 0.15, aStem);
  if (reach > 0.004) {
    vec2  side = vec2(-dir.y, dir.x) * sign(dot(rel, vec2(-dir.y, dir.x)) + 1e-6);
    float a0   = 0.63662 * min(1.67 * beamB / loa, 0.6) / k0;
    float airy = 0.773 * pow(1.0 / (0.6495 * kx), 0.33333);
    for (int f = 0; f < 2; f++) {
      float t = f == 0 ? (mc > 1e-3 ? (1.0 - disc) / (4.0 * mc) : mc) : (1.0 + disc) / (4.0 * max(mc, 0.02));
      float s2 = 1.0 + t * t, sec = sqrt(s2);
      float k = k0 * s2;
      float a = a0 * (1.0 - exp(-k * 0.4 * beamB)) * min(airy, sqrt(6.2831853 / max(kx * sec * s2 * abs(1.0 - 2.0 * t * t) / (1.0 + 2.0 * t * t), 1e-4)));
      /* the divergent family is drawn outside the water her hull has broken, and the transverse abaft her */
      float gate = reach * (f == 0 ? smoothstep(-soft, soft, aft) : smoothstep(beamB * 0.35, beamB * 0.8, across));
      float ak = a * k * gate;
      vec2  g = k0 * sec * (-dir) - k0 * sec * t * side;          // the phase's own gradient, k0 sec^2 long
      float seen = 1.0 - smoothstep(0.8, 3.0, length(vec2(dot(g, hv) * fr, dot(g, vec2(-hv.y, hv.x)) * px)));
      float ph = kx * sec * (1.0 - mc * t) + (f == 0 ? 0.7854 : -0.7854);
      float st = min(ak, 0.40);
      slope += g / k * st * seen * cos(ph);
      lost  += 0.5 * st * st * (1.0 - seen * seen);
      /* r400: what is over-steep has broken, along its crest */
      w += smoothstep(0.22, 0.44, ak) * 0.50 * mix(0.35, smoothstep(0.1, 0.95, sin(ph)), seen);
    }
  }

  /* ── 4. THE BOW WAVE ──────────────────────────────────────────────────────────────
     r400: its height is Noblesse's (2008), 2.2 tan(aE) V^2/g / (1 + F_T), F_T on the draught, and it stands 1.1 V^2/g / (1 + F_T)
     abaft the stem. The water it breaks lies along her side, about two heights broad, and is spent in three of that length.
     A 366 m ship at 20 knots throws one of 3 m. Until r400 it was a half-moon of grey as broad as the ship, on every hull at
     every speed. */
  float FT = 1.0 + V / sqrt(9.81 * 0.4 * beamB), zb = 2.2 / FT * min(1.67 * beamB / loa, 0.6) / k0, xb = 1.1 / (k0 * FT);
  float ub = clamp(aStem / (0.35 * loa), 0.0, 1.0);
  float off = across - 0.5 * beamB * ub * (2.0 - ub);         /* out from her side, the bow taken as a parabola */
  float bw = zb * (1.2 + 1.2 * min(aStem / (3.0 * xb), 1.0)), bs = max(bw, px * 0.7);
  if (aStem > -bs && aStem < 5.0 * xb + bs && off < bs * 1.6) {
    float gr = 1.0 - smoothstep(0.3, 1.2, fr / (zb * 1.2));
    float bn = gr > 0.0 ? mix(0.5, fbm(vec2(aStem / (zb * 1.6) - drift, off / (zb * 0.7))), gr) : 0.5;
    w += smoothstep(-bs * 0.6, bs * 0.8, aStem) * (1.0 - smoothstep(1.5 * xb, 4.5 * xb, aStem)) *
         smoothstep(bs * 1.4, bs * 0.2, off) * (bw / bs) * mix(0.5, smoothstep(0.30, 0.62, bn), gr) * 0.80;
  }

  /* ⚠ and NOT another * spd here — that was applying the speed twice to terms that had
     already taken it, which is how a slow ship ended up with 7% of a wake. */
  return w;
}

void main(){
  if (uHasDepth > 0.5) {
    /* at the REST position: the wave must not carry the coastline with it */
    float e = seaLandAt(vec3(vRest.x, 0.0, vRest.y));
    if (e > 0.0) discard;                      // this is land: let the ground own the pixel
  }
  vec3 V = normalize(uCam - vP);
  vec3 L = normalize(uSun);
  float dist = length(vP.xz - uCam.xz);

  /* ── RIPPLE ON TOP OF SWELL ────────────────────────────────────────────────────────
     The Gerstner sum in the vertex shader carries the waves the geometry can afford to
     resolve. Everything finer than a vertex spacing has to arrive as normal detail, and it
     is what makes water read as water rather than as vinyl: capillary ripple riding on the
     back of every swell, fading out with distance so the horizon does not boil. */
  /* r397: THE SWELL'S NORMAL, WAVE BY WAVE, AT EVERY PIXEL. px is the water one pixel covers across the line of sight and fr along
     it; a sea is never looked at flatter than its own slopes stand, a tenth. A wave fades as its length comes down to the pixel's,
     and the slope that is lost with it is not forgotten: r401 takes what is shown (shownS, the mean square) from the measured
     slope of the whole sea, and what remains spreads the sun's glitter and lifts the angle the sky is seen at. lost is the
     wakes' own, over and above the sea's. */
  float px = 2.0 * length(uCam - vP) / max(uRip, 200.0);
  float fr = px / sqrt(V.y * V.y + 0.01);
  vec2 hv = normalize(V.xz + vec2(1e-5, 0.0));
  vec3 wn = vec3(0.0, 1.0, 0.0);
  float crest = 0.0, varAll = 0.0, varSeen = 0.0, shownS = 0.0, lost = 0.0;
  for (int i = 0; i < 8; i++) {
    if (uWave[i].w <= 0.0) continue;
    vec2  d = normalize(uWave[i].xy);
    float A = uWave[i].w;
#ifdef BT_TIDE
    A *= fetchShare(uFetchAmp[i], vFetch);   // r460: the waves this water's own fetch holds
#endif
    float k = 6.2831853 / max(uWave[i].z, 0.1);
    float seen = 1.0 - smoothstep(0.9, 5.0, k * length(vec2(dot(d, hv) * fr, dot(d, vec2(-hv.y, hv.x)) * px)));
    float e = 0.5 * A * A;
    varAll += e; varSeen += e * seen * seen;
    shownS += k * k * e * seen * seen;
    if (seen <= 0.0) continue;                 // nothing of it shows: no sines
    float om = sqrt(9.81 * k), ph = k * dot(d, vRest + uDrift) - om * uTime + crestPhase(vRest + uDrift, d, k, om, uTime);
    float Q = min(0.72 / max(k * A * 4.0, 1e-4), 1.0);
    float s = sin(ph), co = cos(ph);
    wn.x -= d.x * k * A * co * seen;
    wn.z -= d.y * k * A * co * seen;
    wn.y -= Q * k * A * s * seen;
    crest += A * s * seen;
  }
  wn = normalize(wn);

  float drift = uTime * 0.30;
  /* ── THEIR WAKES — one call per hull with way on, the subject in slot 0 ─────────────
     Overlapping wakes ADD before the clamp: two hulls' aerated water in the same patch of
     sea really is brighter than one's, up to the same ceiling one ship already had. */
  float w = 0.0;
  vec2 wakeS = vec2(0.0);
  float air = 0.0;
#ifdef WAKE_HUB
  /* r398: a fleet's forty wakes are looked up on a grid laid over it, so a pixel asks for the four that can reach it and no others */
  vec2 wg = (vP.xz - uWakeHub.xy) * uWakeHub.z;
  if (wg.x > 0.0 && wg.x < 1.0 && wg.y > 0.0 && wg.y < 1.0) {
    vec4 id = texture2D(uWakeGrid, wg) * 255.0;
    for (int k = 0; k < 4; k++) {
      float n = k == 0 ? id.x : (k == 1 ? id.y : (k == 2 ? id.z : id.w));
      if (n < 0.5) break;
      float cx = (n - 0.5) / float(MAX_WAKES);
      vec4 wp = texture2D(uWakeTab, vec2(cx, 0.25)), wb = texture2D(uWakeTab, vec2(cx, 0.75));
      w += shipWake(vP.xz - wp.xy, wp.zw, wb.x, wb.y, wb.z, dist, drift, hv, fr, px, wakeS, lost, air);
    }
  }
#else
  for (int i = 0; i < MAX_WAKES; i++) {
    if (i >= uWakeN) break;
    vec2 wr = vP.xz - uWakePose[i].xy;
    if (dot(wr, wr) > uWakeBody[i].w) continue;        // r398: w is the square of how far from her any of it can reach (SHIPS_SEA.wakeReach2)
    w += shipWake(vP.xz - uWakePose[i].xy, uWakePose[i].zw,
                  uWakeBody[i].x, uWakeBody[i].y, uWakeBody[i].z, dist, drift, hv, fr, px, wakeS, lost, air);
  }
#endif
  wn = normalize(wn - vec3(wakeS.x, 0.0, wakeS.y));     // both are small: the swell's slopes and the wakes' add
  /* ── r422: THE RACE, WHERE THE STREAM RUNS FASTEST ──────────────────────────────────────────────────────────────────────────────
     U is the stream here in m/s and sd its direction (btStreamField: an ideal fluid's flow through the strait). A stream over
     about a metre a second over a rough bed is turbulent to the surface, and three things show on it.
     (1) Standing waves. A wave whose phase speed upstream equals the stream stands still over the ground: c = sqrt(g / k) = U, so
     its length is 2 pi U^2 / g, 10 m at 4 m/s and 4.7 m at 2.7. They stand in patches, crests across the set.
     (2) Boils: water welling up from the bed spreads in smooth patches some tens of metres across that drift down with the stream.
     (3) Foam in streaks along the set, drifting at the stream's speed.
     How rough, how much foam and how many boils are drawn, not measured: the unresolved slope rises as (U - 0.8)^2 to that of a
     force-7 sea at 4 m/s, and foam covers up to a tenth of the race. Until r422 the neck's water was the basin's. */
  float raceS2 = 0.0, raceFoam = 0.0, raceAk = 0.0;
  vec2 raceN = vec2(0.0);
#ifdef BT_TIDE
  if (uStreamB.z > 0.0) {
    vec2 su = (vRest - uStreamB.xy) / uStreamB.z;
    if (su.x > 0.0 && su.y > 0.0 && su.x < 1.0 && su.y < 1.0) {
      vec4 sT = texture2D(uStream, su);
      float U = sT.r * 4.0 * uStreamB.w;
      float r = smoothstep(1.0, 3.5, U);
      if (r > 0.0) {
        /* ⚠ THE PHASES RUN ALONG THE DAY'S AXIS (uStreamTo), NOT THE LOCAL DIRECTION. dot(position, a direction that varies) moves
           by the position's length times the turn, 24 m a degree a kilometre from the anchor, and the texture's 8-bit directions
           step by half a degree: the first version drew the race as contour lines. The local direction (GB) tilts the normals only. */
        vec2 sd = uStreamTo, sc = vec2(-sd.y, sd.x), sl = normalize(sT.gb * 2.0 - 1.0 + vec2(1e-4, 0.0));
        float al = dot(vRest, sd), ac = dot(vRest, sc);
        float sAl = abs(dot(sd, hv)) * fr + abs(dot(sd, vec2(-hv.y, hv.x))) * px;   // a pixel's reach along the set
        float sAc = abs(dot(sc, hv)) * fr + abs(dot(sc, vec2(-hv.y, hv.x))) * px;   // and across it
        /* the water's drift, as two layers 20 s out of step, each carried at the local rate and faded out before the shear between a
           fast and a slow line of water can stretch it: the same picture at any hour of the clock */
        float ph1 = fract(uTime / 20.0), ph2 = fract(uTime / 20.0 + 0.5), wt = abs(2.0 * ph1 - 1.0);
        float a1 = al - U * ph1 * 20.0, a2 = al - U * ph2 * 20.0 + 37.0;
        /* (2) boils, 60 m by 40, drifting */
        float bS = 1.0 - smoothstep(10.0, 40.0, max(sAl, sAc));
        float bN = bS > 0.0 ? mix(noise(vec2(a1 / 60.0, ac / 40.0) + 3.7), noise(vec2(a2 / 60.0, ac / 40.0) + 8.1), wt) : 0.5;
        float calm = bS * smoothstep(0.60, 0.72, bN);
        /* (3) streaks along the set, 4 m wide and 120 long, wandering 15 m either way over 200 m as the eddies push them;
           unresolved, their share of the surface */
        float tS = 1.0 - smoothstep(2.0, 8.0, sAc);
        float st = 0.5;
        if (tS > 0.0) {
          float m1 = ac + 30.0 * (noise(vec2(a1 / 200.0, ac / 80.0) + 2.1) - 0.5), m2 = ac + 30.0 * (noise(vec2(a2 / 200.0, ac / 80.0) + 6.4) - 0.5);
          st = mix(fbm(vec2(a1 / 120.0, m1 / 4.0)), fbm(vec2(a2 / 120.0, m2 / 4.0) + 5.3), wt);
        }
        raceFoam = r * mix(0.08, smoothstep(0.58, 0.78, st) * 0.4, tS) * (1.0 - calm);
        /* (1) standing waves, fixed over the ground, between the two lengths a quarter of a metre a second apart that bracket U */
        float n = floor(U / 0.25), t = U / 0.25 - n;
        float k1 = 9.81 / max(n * n * 0.0625, 0.5), k2 = 9.81 / ((n + 1.0) * (n + 1.0) * 0.0625);
        float c = mix(cos(k1 * al), cos(k2 * al), t), seen = 1.0 - smoothstep(0.9, 5.0, k2 * sAl);
        float wPatch = smoothstep(0.35, 0.75, noise(vec2(al / 90.0, ac / 30.0) + 11.0));
        raceAk = 0.22 * r * wPatch * (1.0 - calm);
        raceN = -sl * raceAk * c * seen;
        raceS2 = 0.006 * max(U - 0.8, 0.0) * max(U - 0.8, 0.0) * (1.0 - 0.85 * calm) + 0.5 * raceAk * raceAk * (1.0 - seen * seen);
      }
    }
  }
#endif
  vec2 rp = vP.xz * 0.42;
  float rippleFade = 1.0 - smoothstep(uRip * 0.22, uRip, dist);
  float rs = (0.10 + 0.030 * uWind) * rippleFade * (1.0 - 0.6 * air);
  /* r398: noise is taken only where something of it reaches the pixel. Each of these five was taken at every pixel and
     multiplied by nought over most of the sea; what is drawn is the same to a level in 255. */
  vec3 N = wn;
  if (rs > 0.0) N = normalize(wn + vec3((fbm(rp + vec2(drift, drift * 0.4)) - 0.5) * rs, 0.0, (fbm(rp * 2.9 - vec2(drift * 1.7, 0.0)) - 0.5) * rs));
  if (raceAk > 0.0) N = normalize(N + vec3(raceN.x, 0.0, raceN.y));   // r422: the race's standing waves

  /* ── WATER COLOUR IS TRANSMITTED, NOT REFLECTED ────────────────────────────────────
     Deep water is dark because almost nothing comes back. What little does is the blue-green
     that survives longest in seawater — red is gone within a few metres. */
  vec3 deep = vec3(0.014, 0.048, 0.086);
  vec3 shal = vec3(0.036, 0.116, 0.146);
  vec3 body = mix(shal, deep, clamp(dist / (uScale * 8.0), 0.0, 1.0));
#ifdef BT_TIDE
  if (uHasDepth > 1.5) {   // r462: the bed through shallow water
    float clB; vec2 uvB = seaUV(vec3(vRest.x, 0.0, vRest.y), clB);
    body = btBedShow(body, btBedDepth(vec2((uvB.x - 0.5) * 360.0, (0.5 - uvB.y) * 180.0)), V);
  }
#endif
  /* r396: a ship's shadow on the water. The light that comes back out of it, the glitter and the white water lose the sun
     and keep the sky's share; what the surface reflects of the sky is the same in the shadow as out of it. */
  body = mix(body, vec3(0.085, 0.205, 0.235), air);   // r400: water with bubbles in it sends light back
  float vis = shadowOn(vP, vec3(0.0, 1.0, 0.0));
  float sunless = mix(0.38, 1.0, vis);             // class: LIGHT's sky against its sun at 48 degrees
  /* r463: in the Action, the body, the bed through it, the foam and the wakes' white are lit by the hour's sun (btWaterLit, ATMO).
     Until r463 they were lit for a sun 48 degrees up at every hour and dimmed only at night, so at five in the morning the water
     sent back as much light as at noon while the shore beside it took the hour's. What the surface reflects is the sky drawn over
     it and is not touched here. r464: the close-up Sea's water takes the same law (passage.js defines WLIT), so at 3 degrees of
     sun its body and whitecaps are no longer lit as at noon. The Shipwright's and the yard's water define no WLIT and keep
     sunless: their sun is a studio light, not an hour. */
  vec3 litW = vec3(sunless);
#ifdef WLIT
#if WLIT
  litW = btWaterLit(L, vis);
#endif
#endif
  body *= litW;

  /* ── SUBSURFACE SCATTER ON THE BACK OF A WAVE ──────────────────────────────────────
     A wave lit from behind glows green through its crest, because the water there is thin
     and lit from the far side. It is the single most recognisable thing about a real sea and
     no amount of reflection substitutes for it. Strongest where the face is steep and rising. */
  float back = max(0.0, dot(-N, L));
  float rise = smoothstep(0.0, 0.9, crest);
  body += vec3(0.055, 0.185, 0.130) * pow(back, 1.6) * rise * 1.5;

  /* ── SKY, THROUGH FRESNEL ──────────────────────────────────────────────────────────
     Water reflects almost nothing looking straight down and almost everything at a glancing
     angle, which is why the sea is dark under your feet and silver at the horizon. */
  /* r401: HOW ROUGH THE SEA IS IS MEASURED: Cox and Munk (1954), mean square slope 0.003 + 0.00512 U, from photographs of the sun's
     glitter. The waves and the ripple drawn above hold some of it, and s2 is the rest: what is finer than a pixel. A third
     of it is capillary waves that no wave here stands for (class); water full of bubbles is smoother (class). */
  float s2all = 0.003 + 0.00512 * uWind;
  float s2 = min((max(s2all - shownS - 0.030 * rs * rs, 0.33 * s2all)) * (1.0 - 0.65 * air) + lost + raceS2, 0.25);   // r422: and the race's
  float nv = max(dot(N, V), 0.0);
  float fres = 0.02 + 0.98 * pow(1.0 - min(1.0, sqrt(nv * nv + 0.5 * s2)), 5.0);
  /* r401: the sky it reflects is the sky that is drawn over it (skyClear, ATMO), and all of it that Fresnel returns. Until r401 the
     water had a sky of its own, half as bright, and gave back seven tenths of that. */
  vec3 R = reflect(-V, N);
  vec3 sky = skyLit(sqrt(R.y * R.y + 2.0 * s2), dot(R, L), L);
  vec3 col = mix(body, sky, fres);

  /* ── SUN GLITTER ───────────────────────────────────────────────────────────────────
     Not one highlight. A sun track is thousands of separate facets each catching the sun for
     an instant, and it spreads as the wind roughens the surface — narrow and mirror-like in a
     calm, a broad shivering road in a blow. */
  /* r401: the facets are the sea's own slopes, normal about the waves that are drawn, so the radiance is
     E F p / (4 cos(view) cos^4(tilt)) with Smith's shadowing. E is the sun that lights the foam (0.62 of white, at 48 degrees),
     through the air mass it comes through, which reddens it as it sets. Until r401 it was a power of a cosine times the
     view's Fresnel, 0.02 looking down, so from overhead the sun lay on no water and neither a swell nor a wake could be seen. */
  vec3 Hv = normalize(L + V);
  float nh = max(dot(N, Hv), 0.05), t2 = 1.0 / (nh * nh) - 1.0;
  float ml = max(dot(N, L), 0.02), mv = max(nv, 0.02);
  if (L.y > 0.0 && t2 < 12.0 * s2) {
    vec2 al = vec2(ml, mv) / sqrt(s2 * max(1.0 - vec2(ml * ml, mv * mv), 1e-4));
    vec2 g = max((1.0 - 1.259 * al + 0.396 * al * al) / (3.535 * al + 2.181 * al * al), 0.0) * step(al, vec2(1.6));
    float F = 0.02 + 0.98 * pow(1.0 - clamp(dot(V, Hv), 0.0, 1.0), 5.0);
    float glit = F * exp(-t2 / s2) / (3.14159 * s2 * nh * nh * nh * nh * 4.0 * mv * (1.0 + g.x + g.y));
    col += 3.0 * exp(-SUN_TAU * airMass(max(L.y, 0.04))) * smoothstep(0.0, 0.03, L.y) * glit * vis;
  }

  /* ── FOAM WHERE THE CREST OUTRUNS ITSELF ───────────────────────────────────────────
     A wave breaks when its crest moves faster than the wave does. Foam therefore belongs on
     the crests and in the streaks that trail off them, and only once there is wind enough. */
  /* r396: HOW MUCH OF THE SEA IS WHITE IS MEASURED: Monahan and O'Muircheartaigh (1980), W = 3.84e-6 U^3.41, 0.3 per cent
     of the surface at 7 m/s, 3 per cent at 14. A breaker stands where the crest is high against this sea's own
     waves AND in a patch some tens of metres long, so the two together, at unit variance, are cut at the height that a share
     W of a normal surface stands above (Abramowitz and Stegun 26.2.23). Until r396 the crest was in metres against a
     fixed 0.9, so in a force 6 every crest broke along its whole length and the whitecaps lay in level bands. */
  float patchSeen = 1.0 - smoothstep(0.5, 2.0, 0.055 * fr);
  float patchN = patchSeen > 0.0 ? (fbm((vRest + uDrift) * 0.055 + vec2(drift * 0.10, 0.0)) - 0.485) / 0.123 : 0.0;
  float streakFade = 1.0 - smoothstep(uRip * 0.35, uRip * 1.2, dist);
  float foam = capFoam(uWind, crest / max(sqrt(varAll), 0.02), varSeen / max(varAll, 1e-6), patchN, patchSeen);
#ifdef BT_TIDE
  /* r460: Monahan's share is for the sea the day's fetch has raised. On a shorter fetch the sea is younger, and the share falls
     with its peak period: Zhao and Toba (2001) fit whitecap cover to the breaking-wave Reynolds number u*^2 / (nu omega_p),
     W ~ R_B^1.09, so at one wind it goes as Tp^1.09 (uFetchTp, sea.js fetchAmp). Crest and patch are this water's own (varAll).
     The ripple and the fine slope (s2) stay as the day's: they are raised in the first hundred metres of any fetch. */
  foam *= pow(clamp(fetchShare(uFetchTp, vFetch), 0.0, 1.0), 1.09);
#endif
  if (foam > 2e-5) foam *= streakFade > 0.0 ? mix(0.485, smoothstep(0.36, 0.62, fbm(vP.xz * 0.9 + vec2(drift * 1.2, 0.0))), streakFade) : 0.485;
  col = mix(col, vec3(0.86, 0.90, 0.92) * litW, clamp(foam + raceFoam, 0.0, 0.9));   // r422: and the race's

  /* ── THE WHITE OF THEIR WAKES, summed above with their waves ── */
  w = clamp(w, 0.0, 0.85);
  /* aerated water is brighter, and it scatters instead of reflecting */
  col = mix(col, vec3(0.88, 0.92, 0.94) * litW, w);

  /* ── ONE ATMOSPHERE — the same law and the same colour the near ground uses ─────────
     uScale is the eye height, so this used to extinguish over a few hundred metres from a
     deck: the ocean became a featureless dark plate a kilometre from the ship while the coast
     behind it stayed bright. Distance haze is a property of the AIR, not of how high you are
     standing, and 38 km is clear-air visibility over water. */
  col = mix(col, skyLit(0.0, dot(-V, L), L), haze(dist));
  /* night — one factor on the finished water, the same the sky and the ground hold, so a
     moonlit sea sits under a moonlit sky instead of keeping its noon body. The old form
     dimmed only the haze TARGET, and to 0.10 — darker than anything else in the frame kept
     itself, and applied to nothing nearer than the haze. See ATMO.chunk.glsl. */
  col *= atmoBright(L);
#ifdef BT_TIDE
  /* r417: A FIRE IS A LIGHT ON THE WATER. Each burning ship lights the sea by the same facets the sun's glitter is drawn with, the light
     coming from her flames' centre at this pixel's own bearing, so the road of light runs from the fire to the eye and spreads with
     the wind. Her flames are some 12 m across, which widens the facets that can catch them by the angle they fill; the light falls
     off as the square of the range. It is added after the night factor, because the fire is not the sky's light. Drawn, not measured:
     3000 is chosen so that the water a ship's length from her is as bright as her flames' edge. */
  for (int i = 0; i < 8; i++) {
    if (uFire[i].w <= 0.0) continue;
    vec3 Fv = uFire[i].xyz - vP; float d2 = dot(Fv, Fv); vec3 Lf = Fv * inversesqrt(d2);
    vec3 Hf = normalize(Lf + V);
    float sf = s2 + 72.0 / d2, nhf = max(dot(N, Hf), 0.05), tf = 1.0 / (nhf * nhf) - 1.0;
    float Ff = 0.02 + 0.98 * pow(1.0 - clamp(dot(V, Hf), 0.0, 1.0), 5.0);
    float gf = Ff * exp(-tf / sf) / (3.14159 * sf * nhf * nhf * nhf * nhf * 4.0 * mv);
    col += vec3(1.0, 0.48, 0.16) * uFire[i].w * 3000.0 / (d2 + 900.0) * (gf + 0.002) * (1.0 - haze(dist));
  }
#endif

  gl_FragColor = vec4(pow(clamp(col, 0.0, 1.5), vec3(0.4545)), 1.0);
}
