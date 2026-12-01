#!/bin/bash
cd /Users/augustgweon/Ships/build/staging/r394
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
A=("#e=2&f=syracuse&fb=70&fd=8&fz=70" syr70 "#e=2&f=syracuse&fb=250&fd=8&fz=70" syr250 "#e=5&f=woolrun&fb=70&fd=6&fz=130" wool70 "#e=5&f=woolrun&fb=250&fd=6&fz=130" wool250 "#e=6&f=titanicvoy&fb=70&fd=6&fz=350" tit70 "#e=6&f=titanicvoy&fb=250&fd=6&fz=350" tit250)
WURL=http://localhost:$2 "$PY" ../r345/scripts/r345_witness.py wit $1 "${A[@]}"
