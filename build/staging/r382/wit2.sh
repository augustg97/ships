#!/bin/bash
cd /Users/augustgweon/Ships/build/staging/r382
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
F='#v=ship&s=ship-of-the-line&sail=furled'
"$PY" ../r345/scripts/r345_witness.py wit after "$F&b=65&l=48&z=0.3&y=5" waist "#v=ship&s=clipper&sail=furled&b=65&l=48&z=0.3&y=5" clipper
