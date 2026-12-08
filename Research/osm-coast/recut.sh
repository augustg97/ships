#!/bin/sh
# r412: the four Action shore patches, cut by OpenStreetMap's coastline from the pre-cut rasters (r410's inputs).
#   sh Research/osm-coast/recut.sh <dir holding gravelines.png salamis.png lepanto.png myeongnyang.png before the cut> <out dir>
# r435: osm-coast-cut.py floors every water cell between -7.5 and 0 m first (ground the DEM put at sea level, encoded as water 8 cm
# deep: straight lines and rectangles, one of them the Jindo Bridge); the wide patches are floored by Research/floor-sea-level.py.
# r413: --flats/--tide only at Gravelines: SHOM's MHWS and MLWS about mean level (RAM 2019) at Calais, Gravelines and
# Dunkerque. Salamis and Lepanto have under 0.4 m of tide; Myeongnyang's flats are almost unmapped in OSM (one area).
# --dug only at Gravelines, whose harbours were dug out of land; at Salamis OSM's harbours are natural bays (r411 HANDOFF).
# r478: osm-coast-cut.py fills each closed island ring by the cell centres it holds (island_cells), where it used PIL's polygon fill
# with its outline, which rounds a vertex down. 8 of the 11 patches changed (Gravelines, Beachy and Messina did not): every island
# lost the extra cell on its north and west sides, and a rock smaller than a cell now stands in its own cell. With r478's code this
# script, on build/staging/r478/in/ (r459's pre-cut rasters, r474's Wight, r477's Lepanto), gives the shipped files pixel for pixel.
set -e
IN="$1"; OUT="$2"; D="$(cd "$(dirname "$0")" && pwd)"; T="$D/../osm-coast-cut.py"
python3 "$T" "$IN/gravelines.png"  "$OUT/gravelines.png"  "$D/coast-gravelines.json.gz"  --lon0 1.55   --lat0 50.85 --lon1 2.55   --lat1 51.15 --dug "$D/dug-gravelines.json.gz" --cliff "$D/cliff-gravelines.json.gz" \
    --flats "$D/flats-gravelines.json.gz" --tide 1.867:3.27:-3.23,2.100:3.01:-2.84,2.367:2.81:-2.64
python3 "$T" "$IN/salamis.png"     "$OUT/salamis.png"     "$D/coast-salamis.json.gz"     --lon0 23.4   --lat0 37.84 --lon1 23.8   --lat1 38.08 --cliff "$D/cliff-salamis.json.gz"
python3 "$T" "$IN/lepanto.png"     "$OUT/lepanto.png"     "$D/coast-lepanto.json.gz"     --lon0 20.311108386463953 --lat0 38.05 --lon1 21.65  --lat1 38.520219711236656 --cliff "$D/cliff-lepanto.json.gz"
python3 "$T" "$IN/myeongnyang.png" "$OUT/myeongnyang.png" "$D/coast-myeongnyang.json.gz" --lon0 126.1  --lat0 34.38 --lon1 126.6  --lat1 34.72 --cliff "$D/cliff-myeongnyang.json.gz"
# r475: the Lepanto patch begins at 20.95 - 1311 x 0.7/2039 (20.499926434526728), taking in Ithaca and the east of Cephalonia; its old 2039 columns
# keep their sample points. Its pre-cut raster is build/staging/r475/bake-new/lepanto-splice.png: r409's pre-cut raster in the old
# columns, a fresh bake-shore.py --cols 3350 in the new (the fresh bake of the old bbox differs from r409's in 21,010 cells).
# r476: the Lepanto patch runs north to 38.48 + 149 x 0.43/1593 (38.520219711236656), past Ithaca's north end; its old 1593 rows keep
# their sample points. Its pre-cut raster is build/staging/r476/bake-new/lepanto-splice.png: r475's in the old rows (but 69 cells in the
# 9 rows under the old edge, west of 20.95, from the fresh bake), a fresh bake-shore.py --cols 3350 --rows 1742 in the new.
# r477: the Lepanto patch begins at 20.499926434526728 - 550 x 0.7/2039 (20.311108386463953), taking in the whole of Cephalonia's
# west coast; its old 3350 columns keep their sample points. Its pre-cut raster is build/staging/r477/bake-new/lepanto-splice.png:
# r476's in the old columns (but 5 cells in the 9 columns beside the old edge from the fresh bake), a fresh bake-shore.py --cols 3900
# --rows 1742 in the new.
# r452: the Armada's patches off the English coast (battles.json shores). Pre-cut rasters: cornwall.png from r450's bake
# (build/staging/r450/cornwall.png), torbay.png and portland.png from r452's (build/staging/r452/).
python3 "$T" "$IN/cornwall.png"    "$OUT/cornwall.png"    "$D/coast-cornwall.json.gz"    --lon0 -4.95  --lat0 50.08 --lon1 -4.1   --lat1 50.42 --cliff "$D/cliff-cornwall.json.gz"
python3 "$T" "$IN/torbay.png"      "$OUT/torbay.png"      "$D/coast-torbay.json.gz"      --lon0 -3.80  --lat0 50.18 --lon1 -2.95  --lat1 50.72 --cliff "$D/cliff-torbay.json.gz"
python3 "$T" "$IN/portland.png"    "$OUT/portland.png"    "$D/coast-portland.json.gz"    --lon0 -2.95  --lat0 50.30 --lon1 -2.05  --lat1 50.74 --cliff "$D/cliff-portland.json.gz"
# r474: the Wight patch runs east to -1.95 + 2943/2354 (-0.6998), past Selsey Bill, so its old 2354 columns keep their sample points.
# Its pre-cut raster is build/staging/r474/bake-new/wight.png (bake-shore.py over the same bbox; r452's is the first 2354 columns but 18 cells).
python3 "$T" "$IN/wight.png"       "$OUT/wight.png"       "$D/coast-wight.json.gz"       --lon0 -1.95  --lat0 50.40 --lon1 -0.6997875955819881 --lat1 50.85 --cliff "$D/cliff-wight.json.gz"
# r453: 5 August 1588 (Sussex) and Lepanto's 16 and 27 September 1571 (Messina, Corfu). Pre-cut rasters in build/staging/r453/.
python3 "$T" "$IN/beachy.png"      "$OUT/beachy.png"      "$D/coast-beachy.json.gz"      --lon0 -0.10  --lat0 50.62 --lon1 0.78   --lat1 50.90 --cliff "$D/cliff-beachy.json.gz"
python3 "$T" "$IN/messina.png"     "$OUT/messina.png"     "$D/coast-messina.json.gz"     --lon0 15.38  --lat0 37.93 --lon1 15.78  --lat1 38.32 --cliff "$D/cliff-messina.json.gz"
python3 "$T" "$IN/corfu.png"       "$OUT/corfu.png"       "$D/coast-corfu.json.gz"       --lon0 19.72  --lat0 39.42 --lon1 20.18  --lat1 39.82 --cliff "$D/cliff-corfu.json.gz"
# r454: then each cut patch's mapped sea cliffs are drawn as faces (Research/cliff-steepen.py, on the cut raster, once). SRTM
# smears a vertical face over 4-6 cells; the pass raises the smear on the cliff's top side to the ground behind it and lowers its
# foot side to a 1 m beach, only where the water is within 120 m of the line and the ground behind it stands as a face (10 m or
# more, a grade of 0.3 or more to the water). No cell changes between land and water. Myeongnyang has no mapped cliff.
S="$D/../cliff-steepen.py"
# r479: --foreshore at Gravelines, the one patch with flats: its intertidal ground (B 255) counts as the water at a cliff's foot and
# keeps the flat's slope. osm-coast-cut.py now takes the pockets of OSM sea between the coastline and the flat into the flat (77 cells),
# so the flat in front of Cap Blanc-Nez dries at mean sea level, and without the flag all 40 of r454's face cells there went back to SRTM's smear.
python3 "$S" "$OUT/gravelines.png" "$OUT/gravelines.png" "$D/cliff-gravelines.json.gz" --lon0 1.55  --lat0 50.85 --lon1 2.55  --lat1 51.15 --foreshore
python3 "$S" "$OUT/salamis.png"    "$OUT/salamis.png"    "$D/cliff-salamis.json.gz"    --lon0 23.4  --lat0 37.84 --lon1 23.8  --lat1 38.08
python3 "$S" "$OUT/lepanto.png"    "$OUT/lepanto.png"    "$D/cliff-lepanto.json.gz"    --lon0 20.311108386463953 --lat0 38.05 --lon1 21.65 --lat1 38.520219711236656
python3 "$S" "$OUT/cornwall.png"   "$OUT/cornwall.png"   "$D/cliff-cornwall.json.gz"   --lon0 -4.95 --lat0 50.08 --lon1 -4.1  --lat1 50.42
python3 "$S" "$OUT/torbay.png"     "$OUT/torbay.png"     "$D/cliff-torbay.json.gz"     --lon0 -3.80 --lat0 50.18 --lon1 -2.95 --lat1 50.72
python3 "$S" "$OUT/portland.png"   "$OUT/portland.png"   "$D/cliff-portland.json.gz"   --lon0 -2.95 --lat0 50.30 --lon1 -2.05 --lat1 50.74
python3 "$S" "$OUT/wight.png"      "$OUT/wight.png"      "$D/cliff-wight.json.gz"      --lon0 -1.95 --lat0 50.40 --lon1 -0.6997875955819881 --lat1 50.85
python3 "$S" "$OUT/beachy.png"     "$OUT/beachy.png"     "$D/cliff-beachy.json.gz"     --lon0 -0.10 --lat0 50.62 --lon1 0.78  --lat1 50.90
python3 "$S" "$OUT/messina.png"    "$OUT/messina.png"    "$D/cliff-messina.json.gz"    --lon0 15.38 --lat0 37.93 --lon1 15.78 --lat1 38.32
python3 "$S" "$OUT/corfu.png"      "$OUT/corfu.png"      "$D/cliff-corfu.json.gz"      --lon0 19.72 --lat0 39.42 --lon1 20.18 --lat1 39.82
# r469: then the saltmarsh OSM maps seaward of its coastline is lifted out of the sea to a stated marsh platform (Research/marsh-raise.py;
# 0.8 m on the Channel coasts, 0.3 m in the Ionian), keeping a channel a cell wide open for every water body the lift would shut off.
# r470: --channels keeps the marsh cells a creek OSM maps runs through as water (osm-coast/fetch_channels.py s w n e; Corfu's and
# Torbay's fetched over their marsh's extent only), raises gaps in the mapped marsh with it, and routes any other channel along mapped water.
# Only the six patches with marsh on water are lifted; their coast fields below take --marsh, so the waterline is the marsh's edge.
# r472: the water left open through the marsh, and water reaching the sea only through it, is written at the joined depth (2 m, B byte
# clear; --joined-depth), so the Action draws it as still water over mud and not as open sea. shore.bed.cells counts it.
R="$D/../marsh-raise.py"
python3 "$R" "$OUT/wight.png"    "$D/marsh-wight.json.gz"    "$OUT/wight.png"    --channels "$D/chan-wight.json.gz" --level 0.8 --lon0 -1.95 --lat0 50.40 --lon1 -0.6997875955819881 --lat1 50.85
python3 "$R" "$OUT/corfu.png"    "$D/marsh-corfu.json.gz"    "$OUT/corfu.png"    --channels "$D/chan-corfu.json.gz" --level 0.3 --lon0 19.72 --lat0 39.42 --lon1 20.18 --lat1 39.82
python3 "$R" "$OUT/portland.png" "$D/marsh-portland.json.gz" "$OUT/portland.png" --channels "$D/chan-portland.json.gz" --level 0.8 --lon0 -2.95 --lat0 50.30 --lon1 -2.05 --lat1 50.74
python3 "$R" "$OUT/beachy.png"   "$D/marsh-beachy.json.gz"   "$OUT/beachy.png"   --channels "$D/chan-beachy.json.gz" --level 0.8 --lon0 -0.10 --lat0 50.62 --lon1 0.78  --lat1 50.90
python3 "$R" "$OUT/torbay.png"   "$D/marsh-torbay.json.gz"   "$OUT/torbay.png"   --channels "$D/chan-torbay.json.gz" --level 0.8 --lon0 -3.80 --lat0 50.18 --lon1 -2.95 --lat1 50.72
python3 "$R" "$OUT/lepanto.png"  "$D/marsh-lepanto.json.gz"  "$OUT/lepanto.png"  --channels "$D/chan-lepanto.json.gz" --level 0.3 --lon0 20.311108386463953 --lat0 38.05 --lon1 21.65 --lat1 38.520219711236656
# r456: then each cut patch gets its coast field, <patch>-coast.png: the distance from each cell's centre to OSM's coastline,
# signed by the cut raster's land and water (Research/coast-field.py). The shader draws the waterline at its zero, so the coast
# lies on OSM's line inside a cell where it stepped from cell to cell. No cell changes sides.
# r458: --beach adds the G byte, the signed distance to OSM's mapped beach and shingle areas (fetch_beach.py s w n e), which the
# Action lays as sand in place of one drawn width per coast.
F="$D/../coast-field.py"
for P in "gravelines 1.55 50.85 2.55 51.15" "salamis 23.4 37.84 23.8 38.08" "lepanto 20.311108386463953 38.05 21.65 38.520219711236656" \
         "myeongnyang 126.1 34.38 126.6 34.72" "cornwall -4.95 50.08 -4.1 50.42" "torbay -3.80 50.18 -2.95 50.72" \
         "portland -2.95 50.30 -2.05 50.74" "wight -1.95 50.40 -0.6997875955819881 50.85" "beachy -0.10 50.62 0.78 50.90" \
         "messina 15.38 37.93 15.78 38.32" "corfu 19.72 39.42 20.18 39.82"; do
  set -- $P
  M=""; case "$1" in wight|corfu|portland|beachy|torbay|lepanto) M="--marsh $D/marsh-$1.json.gz";; esac
  # r480: a patch with intertidal ground also gets <patch>-flat.png, the coastline's distance signed by the flat (the B byte)
  # r481: and its B byte is the bed under the floor water (EMODnet moved to mean level by SHOM's niveau moyen), so the flat does not
  # end in a 60 m cliff one cell past its last cell
  [ "$1" = gravelines ] && M="$M --flats-field $OUT/$1-flat.png --bed $D/emodnet-gravelines.tif --zh 1.867:4.03,2.100:3.49,2.367:3.24 --tide 1.867:3.27:-3.23,2.100:3.01:-2.84,2.367:2.81:-2.64"
  python3 -W ignore "$F" "$OUT/$1.png" "$D/coast-$1.json.gz" "$OUT/$1-coast.png" --lon0 "$2" --lat0 "$3" --lon1 "$4" --lat1 "$5" \
      --beach "$D/beach-$1.json.gz" --cliff "$D/cliff-$1.json.gz" $M
done
