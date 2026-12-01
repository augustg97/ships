#!/bin/bash
cd /Users/augustgweon/Ships/build/staging/r387
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
WURL=${WURL:-http://localhost:8150} "$PY" ../r345/scripts/r345_witness.py wit $1 "#v=ship&s=ship-of-the-line&sail=furled&b=90&l=6&z=1.0" abeam "#v=ship&s=ship-of-the-line&sail=furled&b=40&l=14&z=0.8" bow "#v=ship&s=ship-of-the-line&sail=furled&b=65&l=48&z=0.3&y=5" waist
