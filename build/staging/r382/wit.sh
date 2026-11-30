#!/bin/bash
cd /Users/augustgweon/Ships/build/staging/r382
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
F='#v=ship&s=ship-of-the-line&sail=furled'
WURL=${WURL:-http://localhost:8149} "$PY" ../r345/scripts/r345_witness.py wit $1 "$F&b=65&l=48&z=0.3&y=5" waist "$F&b=70&l=35&z=0.42&y=5" waist2 
