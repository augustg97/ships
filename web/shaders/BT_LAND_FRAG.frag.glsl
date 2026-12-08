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
varying vec3 vN;          /* r455: the drawn surface's normal (BT_LAND_VERT) */
varying vec2 vDir;        /* r455: how far the ground rises across 180 m, metres, as a vector */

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
uniform vec3 uFootC;    /* r458: the ground at a mapped cliff's foot: the palette's rock, or its sand on a dune coast */
uniform float uBeachM;  /* r457: the beach's width from OSM's line, metres */
uniform vec2  uLandTx;   /* r467: the fine patch's size in cells, for btJoinedAt's cell-centre read */
uniform float uJoinBank; /* r467: 1 = joined water (a lagoon, a creek) lays no beach on its bank; 0 (?jb=0) = every water does */
uniform float uReach;    /* r471: 1 = a look counts water only where waves reach this ground from it; 0 (?bw=0) = any water seen */
uniform float uLandR;    /* r473: the r454 cut, 42 km round the day's anchor, under ?lr=0 for the A/B; 0 = the ground reaches as far as the patch's data */
uniform sampler2D uMarsh; /* r468: the patch's saltmarsh field (Research/marsh-field.py): 128 + metres from a mapped marsh's edge, inside positive */
uniform float uHasMarsh;  /* r468: 1 where the patch carries one (shore.marsh.src); 0 off, or under ?sm=0 */
uniform vec3  uMarshC;    /* r468: the marsh's sward, display gamma (battle.js BT_MARSH) */
uniform vec3  uCreekC;    /* r468: the mud of its creeks and pans, wet, display gamma */

#include "BTSHORE.chunk.glsl"

const float BTL_R = 6371000.0;

/* r468: metres from the edge of the nearest saltmarsh OSM maps, positive inside one (clamped at 127), or BT_NO_COAST where the field
   does not hold (off the fine patch, in its 1.5 km hand-over band) or the patch carries none. Read through btFieldUV, as the
   mapped beaches are: a marsh is where it is mapped, whatever the day's tide does to the water's edge. */
#ifdef BT_TIDE
float btMarshM(vec2 d){
  vec2 uv = btFieldUV(uB, d);
  return (uv.x < 0.0 || uHasMarsh < 0.5) ? BT_NO_COAST : texture2D(uMarsh, uv).r * 255.0 - 128.0;
}
#else
float btMarshM(vec2 d){ return BT_NO_COAST; }
#endif

/* r480: THE FLAT ENDS AT OSM'S COASTLINE, INSIDE THE CELL. The tide's ground was laid by the patch's B byte read bilinearly, a mask
   of 30 m cells, so the sand met the dune grass in steps along the whole coast at Gravelines (r479 wit/wissant-ab.png). The flat
   is the ground OSM maps seaward of its coastline, so its landward edge is that line. uFlatF's R is the line's distance signed by
   the flat, G is 1 where the line is within 45 m of the cell's centre: there the edge is R's zero, drawn over the ground one pixel
   covers (foot), and elsewhere (the flat's drowned seaward edge, a pier) the cells' bilinear mask as before. 0..1, 1 on the flat. */
#ifdef BT_TIDE
float btFlatAt(vec2 d, float foot){
  float tb = btTidalAt(uShore, uB, d);
  vec2 uv = btFieldUV(uB, d);
  if (uv.x < 0.0 || uHasFlatF < 0.5) return tb;
  vec2 f = texture2D(uFlatF, uv).rg;
  float w = max(3.0, foot);
  return mix(tb, smoothstep(-w, w, f.r * 255.0 - 128.0), f.g);
}
#else
float btFlatAt(vec2 d, float foot){ return btTidalAt(uShore, uB, d); }
#endif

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
  /* r454: the land's mesh rides with the camera (battle.js shoreDisc) and reaches 60 km from it. Until r473 the ground it drew
     stopped 42 km from the day's anchor (the world origin), the reach every wide patch is audited to hold. That cut was a circle
     drawn over data the patch holds: the Wight patch reaches 49 km west of 4 August's anchor and 85 km east, and haze at 42 km
     takes only two thirds of the ground's light (ATMO haze), so the land stopped in a visible ring with the sea drawn beyond it.
     A camera aimed at Langstone Harbour on 4 August, 52 km from the anchor, saw no land at all (r472 wit/langT-after.png). The
     ground now reaches as far as the data does: past the wide patch the raster reads -30 m, and the test below drops it there.
     ?lr=0 restores the cut. */
  if (uLandR > 0.0 && dot(vP.xz, vP.xz) > uLandR * uLandR) discard;
  float eF = shoreElevF(vLL);
  /* r456: land is where the coast field says so (BTSHORE btLandAt): OSM's line inside the cell, where the height's sign stepped
     from cell to cell. eF stays the height everything below is coloured and lit by. */
  float cF = btLandAt(uShore, uB, vLL * 57.29577951, eF);
  float cM = btCoastM(uShore, uB, vLL * 57.29577951);   /* r457: metres from OSM's line, or BT_NO_COAST */
  if (cF <= 0.0 && vE < 2.0) discard;
  float dist = length(vP - uCam);
  /* r408: A CHORD OVER THE WATER IS A FACE ONLY IF THE VIEW RAY MEETS THE GROUND BEHIND IT. The disc's cells are 4.5 per cent
     of their range across, 400 m at 9 km, and a chord from a dune's vertex to the sea's leans out over the water for a whole
     cell. Kept wherever it stood 2 m up, it drew every far coast as a staircase of cells (r407 wit/hi-ba.jpg). The coast is
     the raster's: follow the ray on from this point across one cell. If it comes down to the sea before it meets ground that
     stands as high as it is, this pixel is water, and the sea draws it. If it meets the ground, this is the coast's face. */
  float face = -1.0;
  if (cF <= 0.0) {
    vec3 R = (vP - uCam) / dist;                             /* vE - vP.y is the Earth's drop here, built into the disc */
    float hz = max(length(R.xz), 1e-4), cell = 30.0 + 0.045 * sqrt(max(0.0, 2.0 * BTL_R * (vE - vP.y)));
    for (int k = 1; k <= 12; k++) {
      float t = cell * float(k) / 12.0 / hz, y = vE + R.y * t;   /* a twelfth of a cell on over the ground; y over the sea */
      if (y <= 0.0) discard;
      vec3 q = R * t;
      vec2 llq = vLL + vec2(-q.x / (BTL_R * max(0.05, cos(vLL.y))), q.z / BTL_R);
      float h = shoreElevF(llq);
      if (h >= y && btLandAt(uShore, uB, llq * 57.29577951, h) > 0.0) { face = h; break; }   /* r456: ground the field calls land */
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
  /* r455: A FACE IS WHAT THE MESH DRAWS. Where the drawn surface stands steeper than 55 degrees it is a cliff's face, and
     the pixel's plan point says nothing about it: that point can be the flat top or the beach a cell away. On a face the
     normal, the slope and the height that pick the material are the drawn surface's (vN, vE). Gentler ground is as it was.
     Two things find a face. The drawn slope at the vertices (vN) finds one that a vertex stands on. A triangle can also run
     from a flat beach vertex to a flat top vertex, with an upright normal at both ends, and every pixel inside it is face:
     there the drawn height and the raster's height at the pixel's plan point differ by metres. The raster's own slope at
     the plan point is the third: at the brink and the foot the drawn surface leans less than the ground it stands over
     (r455 wit/bhn-dbg.png), and lit by the raster's normal there the face wore bright wedges. The height test holds only
     where the disc's rings are finer than the raster's 30 m (within about 2.4 km of the camera). Farther out a chord
     spans several cells and differs from the raster on any rolling ground. All three count only where the ground rises 20
     to 40 m or more across 180 m: a cliff does, and a low shore drawn by a chord does not. Without that the far coast of
     action-lepanto wore pale wedges (r455 wit/lep-crop.png). A face is lit as facing
     toward the sea side of the coast's direction read across three cells, and as standing at 76 degrees whatever the
     triangle's own lean: a triangle across one cell leans anywhere from 60 to 85 degrees by where its vertices fall, and
     lit at that lean the face swung light and dark in V shapes that are the mesh, not the cliff. */
  float ringM = max(15.0, 0.0125 * length(vP.xz - uCam.xz));
  float wF = max(max(smoothstep(0.42, 0.62, 1.0 - normalize(vN).y), smoothstep(0.42, 0.62, 1.0 - nrm.y)),
                 smoothstep(2.0, 6.0, abs(vE - max(eF, 0.0))) * (1.0 - smoothstep(30.0, 60.0, ringM)))
           * smoothstep(20.0, 40.0, length(vDir));
  vec2 hd = length(vDir) > 1e-3 ? normalize(vDir) : vec2(0.0);
  const float tanF = 4.0;
  vec3 nF = length(hd) > 0.5 ? normalize(vec3(-hd.x * tanF, 1.0, -hd.y * tanF)) : normalize(vN);
  nrm = normalize(mix(nrm, nF, wF));

  /* the named palette: vegetation on the gentle ground, the rock material where the slope
     passes its own threshold, a waterline band where the ground meets the sea */
  /* r408: the ground's own height, not the chord's: max(vE, eF) laid the sand band out by cells too */
  float e0 = face > 0.0 ? face : max(eF <= 0.0 ? vE : eF, 0.0);   /* a ray that met neither in a cell keeps the chord's */
  e0 = mix(e0, max(vE, 0.0), wF);                  /* r455: on a face, the height the pixel is drawn at */
  /* r456: ground the coast field calls land is above the water, whatever the raster's height there: the field puts the
     waterline on OSM's line, up to a cell from where the height crosses 0, and the underwater darkening below took the old
     staircase into the beach as a dark band. It stands at the beach's own height. */
  /* At a cliff's foot the raster ramps from the beach cell to the top cell across 30 m while the mesh draws the beach flat and
     the face upright, so a pixel drawn at beach height had its plan point on the ramp and wore the ramp's grass and rock: the
     beach was olive inside the old waterline and sand outside it, and the staircase stayed in the colour. Land is coloured at
     the lower of the two heights, the raster's and the drawn. */
  if (cF > 0.0) e0 = max(min(e0, max(vE, 0.0)), 0.8);
  float slope = 1.0 - nrm.y;                       /* 0 flat .. ~1 cliff */
  float foot = dist * dist * 4.0e-4 / max(uCam.y - vP.y, 1.0);   /* r401: the ground one pixel covers along the line of sight */
  float g1 = mix(vnoiseB(vP.xz * 0.011), 0.5, smoothstep(45.0, 150.0, foot));   /* vegetation patchiness, ~90 m */
  float g2 = mix(vnoiseB(vP.xz * 0.09), 0.5, smoothstep(5.0, 18.0, foot));      /* ground grain, ~11 m */
  vec3 veg = mix(uVegLo, uVegHi, g1);
  vec3 col = mix(veg, uRock, smoothstep(uRockS.x, uRockS.y, slope));
  col = mix(col, uRock * 1.06, smoothstep(uBare.x, uBare.y, e0) * uBare.z);
  /* r401: sand is low ground WITH THE SEA BESIDE IT. By height alone the polders, which are lower than the dunes before them,
     were a desert of sand to the horizon. Eight looks, 150 m and 450 m off; a basin the sea does not reach is raised (closeBasins). */
  /* r467: A LAGOON'S BANK IS NOT A BEACH. The look counted any water, so the Fleet's landward shore and the banks of the creeks the
     cut joins to the sea (btJoinedAt) wore the same 6 m band of sand as the open coast (r466 wit/fleetB-mud.png). A beach is sand
     because waves break on it and carry the fine grains away; the joined water is closed to the sea's waves from every bearing
     (its fetch is a few hundred metres, r460), and its banks above high water are the land's own cover: grass and reed down to
     the water, with saltmarsh where it floods. So only OPEN water counts. And where the near look (150 m) finds joined water,
     the water in front of this ground is the lagoon, and open sea the far look (450 m) finds beyond it, across a bar such as
     Chesil, does not count either. Chesil's own shingle is OSM's mapped beach (btBeachM below) and keeps its sand. The mud
     the lagoon is floored in shows through its shallow edge (SEA_FRAG btBedShow). ?jb=0 counts every water, for the A/B. */
  /* r471: A BEACH IS GROUND THE SEA'S WAVES REACH. The looks counted any water they landed on, over whatever lay between, so low
     ground 150-450 m behind a saltmarsh, or beside a creek one cell wide, was laid with half the band's sand. At Keyhaven the
     valley floors of the streams that run down into the marsh (0.5-0.9 m, below the marsh's own 0.8 m) wore pale patches in the
     30 m cells' steps (r470 wit/keyT-after.png). Waves that build a beach need open water to grow on and an open path up the
     shore. So a look counts its water only where (1) the water is still there 120 m farther on, and 120 m to either side of that
     point, so a creek, a channel or a slot of water a few cells wide does not count whichever way the look runs along it,
     while open water just past a straight shore seen at a slant does, and (2) the ground between is water, or land below the band's top that no mapped marsh
     covers, read every 75 m along the look, so a marsh strip or a bank two or three cells wide is not stepped over. A marsh,
     a ridge or a bank above uShoreHi between the ground and the sea stops the waves. ?bw=0 counts any water seen, for the A/B. */
  float by = 0.0, byF = 0.0, nearJ = 0.0;
  for (int i = 0; i < 8; i++) {
    float a = 0.7853982 * float(i);
    bool nearL = mod(float(i), 2.0) < 0.5;
    float rL = nearL ? 150.0 : 450.0;
    vec2 dL = vec2(cos(a) / cl, sin(a)) / BTL_R;
    vec2 llL = vLL + dL * rL;
    float w = 1.0 - step(0.0, shoreElevF(llL) - 0.001);
    /* joined water is read off the water seen, before the reach test: a lagoon in the near look still stops the far look */
    float j = w * uJoinBank * btJoinedAt(uShore, uB, llL * 57.29577951, uLandTx);
    w -= j;
    if (w > 0.0 && uReach > 0.5) {
      vec2 dS = vec2(-sin(a) / cl, cos(a)) / BTL_R;
      vec2 llB = llL + dL * 120.0;
      if (max(shoreElevF(llB), max(shoreElevF(llB + dS * 120.0), shoreElevF(llB - dS * 120.0))) > 0.001) w = 0.0;
      for (int k = 1; k <= 5; k++) {
        if (75.0 * float(k) >= rL) break;
        vec2 llP = vLL + dL * 75.0 * float(k);
        float hP = shoreElevF(llP);
        float mP = btMarshM(llP * 57.29577951);
        if (hP > 0.001 && (hP >= uShoreHi || (mP > 0.0 && mP < 0.5 * BT_NO_COAST))) w = 0.0;
      }
    }
    if (nearL) { by += w; nearJ += j; } else byF += w;
  }
  by += nearJ > 0.0 ? 0.0 : byF;
  float keep = max(smoothstep(0.8, uShoreHi, e0), 1.0 - smoothstep(0.0, 2.0, by));
  /* r457: INSIDE A CUT PATCH THE BEACH IS A WIDTH FROM OSM'S LINE. The band above is keyed on the raster's height, interpolated
     between 30 m cells, and a patch's cut sets each cell to land or water: so the 0.8 m to uShoreHi contour ran in steps a cell
     long inside the smooth waterline r456 drew, and the beach at Beachy Head's foot was sand toward the water and olive behind it
     in a staircase (r456 wit/bhq-cab.png). OSM's coastline is the line of mean high water, and the beach is the ground above it
     to the backshore. Where the coast field holds, the ground within the palette's beach width of the line is beach, ending at
     a cliff's face (wF) and where the ground stands 4-10 m above the band's own height, which is a rocky shore or a backshore
     and not beach. Farther than that width, the height band holds as it did (dunes, the polders' edge). The width needs the sea
     beside it as the height band does (by): OSM's line also runs up channels and docks the cut kept as land, and at Gravelines
     the band laid slivers of sand along them in the polders (r457 wit/action-gravelines-ab25.png). */
  /* r458: WHERE THE PATCH CARRIES OSM'S MAPPED BEACHES, THE BEACH IS WHERE THEY ARE. One width per coast was a constant: at 30 m
     it laid a rim round all of Portland's limestone, and it could not give Chesil its 150-200 m. btBeachM is the distance to the
     edge of the nearest natural=beach or natural=shingle area, positive inside one; sand is laid inside it and 5 m past its edge
     (a strip narrower than a 30 m cell reads a few metres negative at both cell centres beside it), except on a face within
     reach of a mapped cliff.
     The height band above still holds everywhere; this replaces only r457's width. */
  float bM = btBeachM(uShore, uB, vLL * 57.29577951);
  float clM = btCliffM(uShore, uB, vLL * 57.29577951);
  /* a steep face ends the beach only near a mapped cliff: a dune's front is steep and is sand (at Gravelines the face test left
     an olive seam in cell steps between the mapped beach and the dune top, r458 wit-grav-ab.png) */
  float kB = 1.0;   /* r480: the mapped beach's own share, laid over the cliff's foot below */
  if (bM < 0.5 * BT_NO_COAST)
    kB = 1.0 - smoothstep(-8.0, -2.0, bM) * (1.0 - wF * (1.0 - smoothstep(95.0, 125.0, clM)));
  else if (cM < 0.5 * BT_NO_COAST)
    keep = min(keep, 1.0 - (1.0 - smoothstep(0.6 * uBeachM, uBeachM, cM)) * (1.0 - smoothstep(uShoreHi + 4.0, uShoreHi + 10.0, e0)) * (1.0 - wF) * smoothstep(0.0, 2.0, by));
  col = mix(uShoreC, col, keep);
  /* r458: THE FOOT OF A MAPPED CLIFF IS ITS FALLEN ROCK. OSM maps no beach under most of Beachy Head and the Seven Sisters, and
     the low ground r454 laid between the face and the water then wore grass. Within 110 m of a mapped cliff line (its top edge)
     and 75 m of the waterline, on ground less than a few metres above the shore band, where no beach is mapped, the ground is the
     face's rock: fallen chalk and the platform the sea cuts. */
  /* r480: THE FOOT IS LAID OVER THE BAND AND UNDER THE MAPPED BEACH. It was laid after both, faded out by the same edge term (bM,
     -8 to -2 m) that faded the beach's sand in, so half way across that edge each covered half and a quarter of the ground showed
     the grass between: an olive line along every mapped beach's edge inside a foot, the length of Wissant bay where OSM maps the
     dune front as a cliff (r480 wit/wis-crop-dbg2). The ground is now laid in the order it lies: the height band's sand, then the
     foot's fallen rock over it, then the mapped beach over both by its own share (kB), so the foot and the beach make whole
     ground across the beach's edge. Under Beachy Head, where OSM maps no beach, the foot's chalk still covers the band's sand.
     On a face near the cliff, where the beach gives way to the face, the foot keeps r458's fade. */
  if (bM < 0.5 * BT_NO_COAST) {
    float cN = 1.0 - smoothstep(95.0, 125.0, clM);
    float rockFoot = cN * (1.0 - smoothstep(60.0, 90.0, cM)) * (1.0 - smoothstep(uShoreHi + 2.0, uShoreHi + 6.0, e0))
               * (1.0 - smoothstep(-8.0, -2.0, bM) * wF * cN);
    col = mix(col, uFootC, rockFoot);
  }
  col = mix(uShoreC, col, kB);
  /* r468: A MAPPED SALTMARSH IS MARSH, NOT PASTURE. r467 took the beach off the banks of the lagoons and creeks and left them the
     palette's grass to the water. Where the bank floods at the spring tides it is saltmarsh: a low sward of cordgrass, sea purslane
     and glasswort over grey mud, cut by creeks a few metres wide that drain it at every ebb, with bare pans where the water stands.
     From the air it is greyer and paler than pasture, and the creeks are dark lines through it. OpenStreetMap maps it as
     wetland=saltmarsh; the patch's marsh field (uMarsh) holds the signed distance to its edge. Inside it (and 5 m past the edge, as
     for a beach, so a strip narrower than a cell is not lost) the ground is the sward, not on a face. The creeks are the zero line
     of a noise ~90 m across, its domain bent by a second (~30 m), so each is a continuous line that meanders and closes on itself,
     3-6 m wide: the shape a creek net takes, not a map of any creek. Their mud is wet and dark (uCreekC). The sward is not one
     plant: sea purslane lines the creeks and the marsh's edge in silver-grey, and cordgrass and the grasses stand darker between,
     in stands tens of metres across (sw, two noises at ~50 m and ~20 m, turned against each other so neither one's grid shows).
     Under a pixel wider than they are, the creeks fade to their share of the marsh and the stands to their mean. ?sm=0 draws
     the ground as before. */
  float mM = btMarshM(vLL * 57.29577951);
  if (mM < 0.5 * BT_NO_COAST) {
    float mk = smoothstep(-8.0, -2.0, mM) * (1.0 - wF);
    vec2 pm = vP.xz;
    vec2 wq = pm * 0.011 + 0.9 * vec2(vnoiseB(pm * 0.033), vnoiseB(pm * 0.033 + 17.0));
    float creek = mix(1.0 - smoothstep(0.012, 0.028, abs(vnoiseB(wq) - 0.5)), 0.1, smoothstep(3.0, 12.0, foot));
    float sw = mix(0.6 * vnoiseB(pm * 0.021 + 11.0) + 0.4 * vnoiseB(mat2(0.8, -0.6, 0.6, 0.8) * pm * 0.047 + 3.0), 0.5,
                   smoothstep(12.0, 40.0, foot));
    vec3 sward = uMarshC * mix(0.88, 1.08, sw) * (0.95 + 0.1 * g1);
    col = mix(col, mix(sward, uCreekC, creek), mk);
  }
  /* r413: the ground the tide uncovers is sand or mud however far the water has fallen below it. By height above the water the
     band went to grass more than 4 m up, and at low water the Platier d'Oye's flats read as fields (r413 wit/grav-base-vs-final.png). */
  col = mix(col, uShoreC, btFlatAt(vLL * 57.29577951, foot));   /* r480: to OSM's line inside the cell */
  /* r455: a face's grain runs along it and up it. Sampled in plan, every height of a wall read one value and the grain fell
     down the face in stripes. A chalk or limestone face is bedded: its layers run level along the cliff a few metres
     apart (the Seven Sisters' flint bands, Portland's beds), so on a face the grain is drawn on the face's own (along, up)
     plane, and the beds as a level band stretched along it. Each fades as it shrinks under a pixel or two. */
  /* The along coordinate is the world's own X or Z, whichever the face runs nearer, blended where it runs between (a
     triplanar read). A projection onto the coast's local direction swung by hundreds of metres wherever that direction
     turned, since the world's origin is kilometres away, and drew the grain in chevrons. */
  float fF = dist * 7.0e-4;                        /* metres a pixel spans on a face seen square */
  vec2 tw = pow(abs(hd) + 1e-3, vec2(4.0)); tw /= tw.x + tw.y;    /* facing X: the face runs along Z */
  float g2f = mix(tw.x * vnoiseB(vec2(vP.z * 0.09, vE * 0.09)) + tw.y * vnoiseB(vec2(vP.x * 0.09, vE * 0.09) + 17.0),
                  0.5, smoothstep(5.0, 18.0, fF));
  float bed = mix(tw.x * vnoiseB(vec2(vP.z * 0.004, vE * 0.45)) + tw.y * vnoiseB(vec2(vP.x * 0.004, vE * 0.45) + 17.0),
                  0.5, smoothstep(0.6, 1.5, fF));
  g2 = mix(g2, mix(0.5, g2f, 0.5), wF);            /* a chalk or limestone face is more even than ground cover */
  col *= mix(1.0, 0.93 + 0.14 * bed, wF * smoothstep(uRockS.x, uRockS.y, slope));
  col *= 0.88 + 0.24 * g2;

  /* underwater ground: wet dark rock, so the seabed seen through a wave trough is not beige */
  col = mix(vec3(0.10, 0.14, 0.13), col, smoothstep(-1.5, 0.8, e0));

  /* lit by the Action's sun and its sky. r404: the key's share falls with the sun's height and takes its colour, the moon's comes from
     where the rig has it, and the air between is the sky toward that sun. r465: by ATMO's groundLit, in linear light, with the sky's
     share the water's and the ships'. Until r465 the light multiplied the colour before the gamma, a sky share of 0.18. */
  vec3 L = normalize(uSun);

  col = pow(mix(pow(col, vec3(2.2)) * groundLit(nrm, L) * atmoBright(uSun), skyLit(0.0, dot(normalize(vP - uCam), L), L) * atmoBright(uSun), haze(dist)), vec3(0.4545));

  gl_FragColor = vec4(col, 1.0);
}
