#!/bin/bash
cd /Users/augustgweon/Ships/build/staging/r389
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
WURL=${WURL:-http://localhost:8150} "$PY" ../r345/scripts/r345_witness.py wit c "#v=ship&s=ship-of-the-line&sail=furled&b=55&l=5&z=0.5&y=2" bow "#v=ship&s=ship-of-the-line&b=325&l=12&z=0.8" set
