#!/bin/bash
cd /Users/augustgweon/Ships/build/staging/r385
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
WURL=${WURL:-http://localhost:8149} "$PY" ../r345/scripts/r345_witness.py wit $1 "#v=ship&s=ship-of-the-line&sail=furled&b=65&l=48&z=0.3&y=5" s74 "#v=ship&s=ship-of-the-line&sail=furled&b=300&l=28&z=0.3&y=5" s74q
