S=Research/cliff-steepen.py; D=Research/osm-coast; OUT=build/staging/r454/re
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
