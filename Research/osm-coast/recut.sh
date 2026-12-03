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
