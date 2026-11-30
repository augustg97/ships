#!/bin/bash
cd /Users/augustgweon/Ships/build/staging/r384
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
q='&sail=furled&b=60&l=38&z=0.35&y=4'
WURL=http://localhost:8149 "$PY" ../r345/scripts/r345_witness.py wit $1 "#v=ship&s=ship-of-the-line&sail=furled&b=65&l=48&z=0.3&y=5" s74 "#v=ship&s=wyoming&sail=furled&b=60&l=30&z=0.3&y=5" wyo "#v=ship&s=east-indiaman$q" ei "#v=ship&s=clipper$q" clip "#v=ship&s=fluyt$q" flu "#v=ship&s=treasure-ship$q" tre
