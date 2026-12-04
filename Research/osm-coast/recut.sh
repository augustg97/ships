#!/bin/sh
# r412: the four Action shore patches, cut by OpenStreetMap's coastline from the pre-cut rasters (r410's inputs).
#   sh Research/osm-coast/recut.sh <dir holding gravelines.png salamis.png lepanto.png myeongnyang.png before the cut> <out dir>
# r435: osm-coast-cut.py floors every water cell between -7.5 and 0 m first (ground the DEM put at sea level, encoded as water 8 cm
# deep: straight lines and rectangles, one of them the Jindo Bridge); the wide patches are floored by Research/floor-sea-level.py.
# r413: --flats/--tide only at Gravelines: SHOM's MHWS and MLWS about mean level (RAM 2019) at Calais, Gravelines and
# Dunkerque. Salamis and Lepanto have under 0.4 m of tide; Myeongnyang's flats are almost unmapped in OSM (one area).
# --dug only at Gravelines, whose harbours were dug out of land; at Salamis OSM's harbours are natural bays (r411 HANDOFF).
set -e
IN="$1"; OUT="$2"; D="$(cd "$(dirname "$0")" && pwd)"; T="$D/../osm-coast-cut.py"
python3 "$T" "$IN/gravelines.png"  "$OUT/gravelines.png"  "$D/coast-gravelines.json.gz"  --lon0 1.55   --lat0 50.85 --lon1 2.55   --lat1 51.15 --dug "$D/dug-gravelines.json.gz" --cliff "$D/cliff-gravelines.json.gz" \
    --flats "$D/flats-gravelines.json.gz" --tide 1.867:3.27:-3.23,2.100:3.01:-2.84,2.367:2.81:-2.64
python3 "$T" "$IN/salamis.png"     "$OUT/salamis.png"     "$D/coast-salamis.json.gz"     --lon0 23.4   --lat0 37.84 --lon1 23.8   --lat1 38.08 --cliff "$D/cliff-salamis.json.gz"
python3 "$T" "$IN/lepanto.png"     "$OUT/lepanto.png"     "$D/coast-lepanto.json.gz"     --lon0 20.95  --lat0 38.05 --lon1 21.65  --lat1 38.48 --cliff "$D/cliff-lepanto.json.gz"
python3 "$T" "$IN/myeongnyang.png" "$OUT/myeongnyang.png" "$D/coast-myeongnyang.json.gz" --lon0 126.1  --lat0 34.38 --lon1 126.6  --lat1 34.72 --cliff "$D/cliff-myeongnyang.json.gz"
# r452: the Armada's patches off the English coast (battles.json shores). Pre-cut rasters: cornwall.png from r450's bake
# (build/staging/r450/cornwall.png), torbay.png and portland.png from r452's (build/staging/r452/).
python3 "$T" "$IN/cornwall.png"    "$OUT/cornwall.png"    "$D/coast-cornwall.json.gz"    --lon0 -4.95  --lat0 50.08 --lon1 -4.1   --lat1 50.42 --cliff "$D/cliff-cornwall.json.gz"
python3 "$T" "$IN/torbay.png"      "$OUT/torbay.png"      "$D/coast-torbay.json.gz"      --lon0 -3.80  --lat0 50.18 --lon1 -2.95  --lat1 50.72 --cliff "$D/cliff-torbay.json.gz"
python3 "$T" "$IN/portland.png"    "$OUT/portland.png"    "$D/coast-portland.json.gz"    --lon0 -2.95  --lat0 50.30 --lon1 -2.05  --lat1 50.74 --cliff "$D/cliff-portland.json.gz"
python3 "$T" "$IN/wight.png"       "$OUT/wight.png"       "$D/coast-wight.json.gz"       --lon0 -1.95  --lat0 50.40 --lon1 -0.95  --lat1 50.85 --cliff "$D/cliff-wight.json.gz"
# r453: 5 August 1588 (Sussex) and Lepanto's 16 and 27 September 1571 (Messina, Corfu). Pre-cut rasters in build/staging/r453/.
python3 "$T" "$IN/beachy.png"      "$OUT/beachy.png"      "$D/coast-beachy.json.gz"      --lon0 -0.10  --lat0 50.62 --lon1 0.78   --lat1 50.90 --cliff "$D/cliff-beachy.json.gz"
python3 "$T" "$IN/messina.png"     "$OUT/messina.png"     "$D/coast-messina.json.gz"     --lon0 15.38  --lat0 37.93 --lon1 15.78  --lat1 38.32 --cliff "$D/cliff-messina.json.gz"
python3 "$T" "$IN/corfu.png"       "$OUT/corfu.png"       "$D/coast-corfu.json.gz"       --lon0 19.72  --lat0 39.42 --lon1 20.18  --lat1 39.82 --cliff "$D/cliff-corfu.json.gz"
# r454: then each cut patch's mapped sea cliffs are drawn as faces (Research/cliff-steepen.py, on the cut raster, once). SRTM
# smears a vertical face over 4-6 cells; the pass raises the smear on the cliff's top side to the ground behind it and lowers its
# foot side to a 1 m beach, only where the water is within 120 m of the line and the ground behind it stands as a face (10 m or
# more, a grade of 0.3 or more to the water). No cell changes between land and water. Myeongnyang has no mapped cliff.
S="$D/../cliff-steepen.py"
python3 "$S" "$OUT/gravelines.png" "$OUT/gravelines.png" "$D/cliff-gravelines.json.gz" --lon0 1.55  --lat0 50.85 --lon1 2.55  --lat1 51.15
python3 "$S" "$OUT/salamis.png"    "$OUT/salamis.png"    "$D/cliff-salamis.json.gz"    --lon0 23.4  --lat0 37.84 --lon1 23.8  --lat1 38.08
python3 "$S" "$OUT/lepanto.png"    "$OUT/lepanto.png"    "$D/cliff-lepanto.json.gz"    --lon0 20.95 --lat0 38.05 --lon1 21.65 --lat1 38.48
python3 "$S" "$OUT/cornwall.png"   "$OUT/cornwall.png"   "$D/cliff-cornwall.json.gz"   --lon0 -4.95 --lat0 50.08 --lon1 -4.1  --lat1 50.42
python3 "$S" "$OUT/torbay.png"     "$OUT/torbay.png"     "$D/cliff-torbay.json.gz"     --lon0 -3.80 --lat0 50.18 --lon1 -2.95 --lat1 50.72
python3 "$S" "$OUT/portland.png"   "$OUT/portland.png"   "$D/cliff-portland.json.gz"   --lon0 -2.95 --lat0 50.30 --lon1 -2.05 --lat1 50.74
python3 "$S" "$OUT/wight.png"      "$OUT/wight.png"      "$D/cliff-wight.json.gz"      --lon0 -1.95 --lat0 50.40 --lon1 -0.95 --lat1 50.85
python3 "$S" "$OUT/beachy.png"     "$OUT/beachy.png"     "$D/cliff-beachy.json.gz"     --lon0 -0.10 --lat0 50.62 --lon1 0.78  --lat1 50.90
python3 "$S" "$OUT/messina.png"    "$OUT/messina.png"    "$D/cliff-messina.json.gz"    --lon0 15.38 --lat0 37.93 --lon1 15.78 --lat1 38.32
python3 "$S" "$OUT/corfu.png"      "$OUT/corfu.png"      "$D/cliff-corfu.json.gz"      --lon0 19.72 --lat0 39.42 --lon1 20.18 --lat1 39.82
