/* r407: THE ACTION'S GROUND IS TWO RASTERS. The fine patch (~30 m) covers the water a battle is fought on; the land disc
 * reaches 42 km, and past the fine patch's edge the ground was -30 m, so the coast stopped in a straight line and the land
 * beyond it was sea. The wide patch (150 m, battle.shore.wide) covers 45 km round every day that reaches the fine one; it
 * is drawn outside the fine patch, and the fine one takes over across 1.5 km inside its edge, so there is no step.
 * battle.js btShoreElev is the same rule on the CPU. Degrees in, metres out. */
uniform sampler2D uShoreW;
/* r413: THE TIDE. The fine patch's B channel marks the intertidal ground (Research/osm-coast-cut.py --flats); the day's tide,
 * in metres about mean sea level (battles.json tide, Research/tide-establishment.py), is taken off the ground there, so the
 * water stands that much higher on the flats. Elsewhere the ground is as drawn: a polder behind its dunes does not flood.
 * Only the Action's materials define BT_TIDE. */
#ifdef BT_TIDE
uniform float uTide;
#define BT_TIDE_OF(t) (uTide * t.b)
#else
#define BT_TIDE_OF(t) 0.0
#endif
uniform vec4 uBW;
float btDec(vec3 t){ return (t.r * 65280.0 + t.g * 255.0) / 65535.0 * 20000.0 - 11000.0; }
/* r413: 1 on the fine patch's intertidal ground, 0 elsewhere */
float btTidalAt(sampler2D sF, vec4 bF, vec2 d){
  vec2 q = (d - bF.xy) / (bF.zw - bF.xy);
  if (q.x <= 0.0 || q.x >= 1.0 || q.y <= 0.0 || q.y >= 1.0) return 0.0;
  return texture2D(sF, vec2(q.x, 1.0 - q.y)).b;
}
float btShoreAt(sampler2D sF, vec4 bF, vec2 d){
  float e = -30.0;
  bool w = uBW.z > uBW.x;
  vec2 q = (d - uBW.xy) / max(uBW.zw - uBW.xy, vec2(1e-6));
  if (w && q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) e = btDec(texture2D(uShoreW, vec2(q.x, 1.0 - q.y)).rgb);
  q = (d - bF.xy) / (bF.zw - bF.xy);
  if (q.x <= 0.0 || q.x >= 1.0 || q.y <= 0.0 || q.y >= 1.0) return e;
  vec3 tf = texture2D(sF, vec2(q.x, 1.0 - q.y)).rgb;
  float f = btDec(tf) - BT_TIDE_OF(tf);
  if (!w) return f;
  vec2 m = min(d - bF.xy, bF.zw - d) * vec2(111195.0 * cos(d.y * 0.01745329), 111195.0);
  return mix(e, f, smoothstep(0.0, 1500.0, min(m.x, m.y)));
}
/* r456: THE WATERLINE IS OSM'S LINE INSIDE A CELL. Land and water were told apart by the sign of btShoreAt, and every cell of a
 * cut patch is land or water, so the sign changed only between cell centres and a coast at an angle to the grid was drawn as a
 * staircase of 30 m cells (r455 wit/bhq-b5.png). uCoast (battles.json shore.coast, Research/coast-field.py) holds, a byte a cell,
 * 128 + the distance in metres from the cell's centre to OSM's coastline, signed by the cell's own land or water, so its zero
 * lies where OSM's line crosses between a land centre and a water centre. This returns it in place of e inside the fine patch;
 * e itself (the height) on the intertidal ground when the day has a tide, where the tide moves the water's edge, and in the
 * 1.5 km where the fine patch hands over to the wide one. Only the Action's materials carry it (BT_TIDE); a positive return is land. */
#ifdef BT_TIDE
uniform sampler2D uCoast;
uniform float uHasCoast;
uniform float uHasBeach;   /* r458: the coast field's G byte holds OSM's mapped beaches (Research/coast-field.py --beach) */
uniform sampler2D uFlatF;  /* r480: the flat's landward edge (Research/coast-field.py --flats-field, shore.flatEdge): R the coastline's */
uniform float uHasFlatF;   /*   distance signed + on the flat, G 1 where that line is within 45 m. BT_LAND and the sea set it; ?fe=0 */
/* r457: btCoastM is the field itself, in metres from OSM's line (land positive), or BT_NO_COAST wherever btLandAt hands back
 * the height. BT_LAND_FRAG lays the beach out by it. */
#define BT_NO_COAST 1.0e4
/* r459: the field's texel coordinate inside the fine patch and clear of its 1.5 km hand-over band, or vec2(-1). The mapped
   beaches and cliffs (G, B) read through this alone: the tide moves the water's edge, not where a beach or a cliff is. Gated by
   the tide as well (btCoastUV below), r458's beach term was off on every cell beside the intertidal ground, and the gate's edge
   traced that ground's 30 m cells: at Gravelines the mapped beach stopped in steps with an olive seam along them (r459
   wit/grav-dbg-crop.png: red the mapped-beach term, blue the gate). */
vec2 btFieldUV(vec4 bF, vec2 d){
  if (uHasCoast < 0.5) return vec2(-1.0);
  vec2 q = (d - bF.xy) / (bF.zw - bF.xy);
  if (q.x <= 0.0 || q.x >= 1.0 || q.y <= 0.0 || q.y >= 1.0) return vec2(-1.0);
  vec2 m = min(d - bF.xy, bF.zw - d) * vec2(111195.0 * cos(d.y * 0.01745329), 111195.0);
  if (uBW.z > uBW.x && min(m.x, m.y) < 1500.0) return vec2(-1.0);
  return vec2(q.x, 1.0 - q.y);
}
/* r458: the waterline field's texel coordinate where it holds, or vec2(-1) wherever btLandAt hands back the height: also on the
   intertidal ground when the day has a tide, where the water's edge is the tide's and not OSM's mean high water */
vec2 btCoastUV(sampler2D sF, vec4 bF, vec2 d){
  vec2 uv = btFieldUV(bF, d);
  /* r480: the intertidal ground is the flat's side of its edge, OSM's coastline. Tested as the B byte read bilinearly above 0, the
     gate also closed over the land within a cell of every flat cell, a staircase: the dune foot's sand (BT_LAND_FRAG rockFoot,
     keyed on this field) stopped at it and left teeth of grass along the whole of Wissant bay (r480 wit/wis-crop-dbg). Where the
     flat's edge field holds, the side of the line decides. */
  if (uv.x >= 0.0 && uTide != 0.0 && uHasFlatF > 0.5) {
    vec2 f = texture2D(uFlatF, uv).rg;
    if (f.y > 0.5) return f.x * 255.0 >= 128.0 ? vec2(-1.0) : uv;
  }
  if (uv.x >= 0.0 && uTide != 0.0 && texture2D(sF, uv).b > 0.002) return vec2(-1.0);
  return uv;
}
float btCoastM(sampler2D sF, vec4 bF, vec2 d){
  vec2 uv = btCoastUV(sF, bF, d);
  return uv.x < 0.0 ? BT_NO_COAST : texture2D(uCoast, uv).r * 255.0 - 128.0;
}
/* r458: metres from the edge of the nearest beach or shingle area OSM maps, positive inside one (clamped at 127), or
   BT_NO_COAST where the field does not hold or the patch carries no beach record */
float btBeachM(sampler2D sF, vec4 bF, vec2 d){
  vec2 uv = btFieldUV(bF, d);
  return (uv.x < 0.0 || uHasBeach < 0.5) ? BT_NO_COAST : texture2D(uCoast, uv).g * 255.0 - 128.0;
}
/* r458: metres from the nearest cliff line OSM maps (its top edge), clamped at 127, under the same conditions as btBeachM (r459: not gated by the tide) */
float btCliffM(sampler2D sF, vec4 bF, vec2 d){
  vec2 uv = btFieldUV(bF, d);
  return (uv.x < 0.0 || uHasBeach < 0.5) ? BT_NO_COAST : texture2D(uCoast, uv).b * 255.0;
}
float btLandAt(sampler2D sF, vec4 bF, vec2 d, float e){
  float c = btCoastM(sF, bF, d);
  return c > 0.5 * BT_NO_COAST ? e : c;
}
/* r460: THE OPEN WATER UPWIND OF A POINT, in metres: how far the wind has blown over water to reach it (WAVE_MESH fetchShare).
   d is the point in degrees, up the way the wind comes FROM as degrees per metre (east, north), cap the farthest worth looking.
   It walks upwind and stops on the first land after water: a point that stands on land itself looks past its own ground, so a
   vertex on the shore does not becalm the water beside it. Each step is the coast field's distance to OSM's line, which cannot
   step over a coast (Chesil Beach is 150 m across, the field's reach 127 m), and no less than a quarter of the way already walked:
   land narrower than that, under 14 degrees as the point sees it, is stepped over. Its lee fills in from the sides within a few of
   its own breadths, as the three rays' spread says (SEA_VERT), and the walk costs half as many steps. Off the field it steps on the height's sign alone, and past the last
   patch (the wide one, or the fine where there is no wide) it stops: btShoreAt draws no land there, so the walk would run on to
   the cap, and stopping says the same at a quarter of the cost. */
float btFetchM(sampler2D sF, vec4 bF, vec2 d, vec2 up, float cap){
  float t = 0.0;
  bool wet = false;
  vec4 o = uBW.z > uBW.x ? uBW : bF;
  for (int i = 0; i < 48; i++) {
    vec2 q = d + up * t;
    if (q.x <= o.x || q.x >= o.z || q.y <= o.y || q.y >= o.w) return cap;
    float c = btCoastM(sF, bF, q);
    float e = c > 0.5 * BT_NO_COAST ? btShoreAt(sF, bF, q) : c;
    if (e > 0.0) { if (wet) return t; }
    else wet = true;
    float st = c > 0.5 * BT_NO_COAST ? 30.0 : max(abs(c) * 0.85, 12.0);
    t += max(st, 0.25 * t);
    if (t > cap) return cap;
  }
  return cap;
}
/* r467: 1 where the fine patch's cell is JOINED water: above the -8 m floor (Research/floor-sea-level.py) with no tide mark (the
   B channel unset), the lagoons and creeks the cut joined to the sea through a mouth one or two cells wide (shore.bed.cells counts
   them; SEA_FRAG btCellBed floors them in mud). 0 on land, on open water, on the intertidal ground, and off the fine patch.
   BT_LAND_FRAG uses it to tell the sea's shore from a lagoon's bank. tx is the patch's size in cells. Each cell is read at its
   centre, because the texture is filtered: between a land cell and a -8 m floor cell the blend passes through every depth above
   the floor with no tide mark, and read filtered it marked a half-cell strip along every coast as joined (r467
   witF-linear/action-ebb-diff.png). A point is joined if any of the four cells the filter blends there is: the height test it
   is paired with (btShoreAt) is filtered, so a point it calls water beside a joined cell is that cell's water. Read at the
   one nearest cell, the two disagreed along the bank and laid straight lines of sand a cell long (r467 wit/looe-zoom.png). */
float btJoinedCell(sampler2D sF, vec2 uv){
  vec3 t = texture2D(sF, uv).rgb;
  float h = btDec(t);
  return (h <= 0.0 && h > -7.4 && t.b < 0.5) ? 1.0 : 0.0;
}
float btJoinedAt(sampler2D sF, vec4 bF, vec2 d, vec2 tx){
  vec2 q = (d - bF.xy) / (bF.zw - bF.xy);
  if (q.x <= 0.0 || q.x >= 1.0 || q.y <= 0.0 || q.y >= 1.0 || tx.x < 1.0) return 0.0;
  vec2 i = floor(vec2(q.x, 1.0 - q.y) * tx - 0.5);
  return max(max(btJoinedCell(sF, (i + vec2(0.5, 0.5)) / tx), btJoinedCell(sF, (i + vec2(1.5, 0.5)) / tx)),
             max(btJoinedCell(sF, (i + vec2(0.5, 1.5)) / tx), btJoinedCell(sF, (i + vec2(1.5, 1.5)) / tx)));
}
#else
#define BT_NO_COAST 1.0e4
float btCoastM(sampler2D sF, vec4 bF, vec2 d){ return BT_NO_COAST; }
float btBeachM(sampler2D sF, vec4 bF, vec2 d){ return BT_NO_COAST; }
float btCliffM(sampler2D sF, vec4 bF, vec2 d){ return BT_NO_COAST; }
float btLandAt(sampler2D sF, vec4 bF, vec2 d, float e){ return e; }
float btJoinedAt(sampler2D sF, vec4 bF, vec2 d, vec2 tx){ return 0.0; }
#endif
