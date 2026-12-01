#!/bin/bash
cd /Users/augustgweon/Ships/build/staging/r391
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
grep CHANGED score1.out | while read f p m v; do case $f in
 shipwright*) w="the 74's masts and yards have Steel's lengths, diameters and tapers, the mizen's staysails hang on their stays, and the taller rig sets the camera a little farther off (the card reads 48.2 m, deck to truck)";;
 ship-steamer) w="only the 74 at its left edge, whose masts and yards changed";;
 *) continue;; esac
 "$PY" scripts/accept.py run1 $f "$p / $m" "$w" mv1.png,mv2.png,mv3.png; done
