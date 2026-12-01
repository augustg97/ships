#!/bin/bash
cd /Users/augustgweon/Ships/build/staging/r389
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
grep CHANGED score0.out | while read f p m v; do case $f in
 shipwright*) w="the 74's bow is Steel's: the stem stands upright, the bowsprit lies on its head at 26.4 degrees with the headsails on it, and the head and the beakhead bulkhead are drawn before the forecastle";;
 *) continue;; esac
 "$PY" scripts/accept.py run1 $f "$p / $m" "$w" mv1.png,mv2.png; done
