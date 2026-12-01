#!/bin/bash
cd /Users/augustgweon/Ships/build/staging/r390
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
A=("#v=ship&s=ship-of-the-line&sail=furled&b=90&l=6&z=1.0" abeam "#v=ship&s=ship-of-the-line&sail=furled&b=35&l=16&z=0.6" bow "#v=ship&s=ship-of-the-line&sail=furled&b=8&l=20&z=0.7" ahead)
[ -n "$2" ] && A=("${A[@]:$(( ($2)*2 )):2}")
WURL=${WURL:-http://localhost:8150} "$PY" ../r345/scripts/r345_witness.py wit $1 "${A[@]}"
