#!/bin/bash
cd /Users/augustgweon/Ships/build/staging/r393
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
A=("#v=ship&s=preussen&b=60&l=8&z=0.8" preussen "#v=ship&s=ship-of-the-line&b=130&l=10&z=0.7" sol "#v=ship&s=carrack&b=60&l=6&z=0.9" carrack "#v=ship&s=junk&b=90&l=6&z=1" junk)
[ -n "$2" ] && A=("${A[@]:$(( ($2)*2 )):2}")
WURL=${WURL:-http://localhost:8150} "$PY" ../r345/scripts/r345_witness.py wit $1 "${A[@]}"
