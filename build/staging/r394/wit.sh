#!/bin/bash
# wit.sh <tag> <port> <first> <count>
cd /Users/augustgweon/Ships/build/staging/r394
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
A=("#v=ship&s=ship-of-the-line&b=50&l=10&z=0.7" sol50 "#v=ship&s=ship-of-the-line&b=230&l=10&z=0.7" sol230 "#v=ship&s=clipper&b=130&l=8&z=0.8" clip130 "#v=ship&s=titanic&b=230&l=10&z=0.7" tit230 "#v=ship&s=titanic&b=50&l=10&z=0.7" tit50 "#v=ship&s=carrier&b=230&l=14&z=0.8" car230 "#e=5&f=woolrun" woolrun "#e=6&f=titanicvoy" titvoy "#e=4&t=1590&c=-45.3,-24.1&z=300000" mapfloor)
[ -n "$3" ] && A=("${A[@]:$(( ($3)*2 )):$(( ($4)*2 ))}")
WURL=http://localhost:$2 "$PY" ../r345/scripts/r345_witness.py wit $1 "${A[@]}"
