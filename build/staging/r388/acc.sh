#!/bin/bash
cd /Users/augustgweon/Ships/build/staging/r388
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
grep CHANGED score0.out | while read f p m v; do case $f in
 shipwright-astern) w="the 74's stern: her sides lean in from the gun deck to the taffrail, the galleries with them, and the tuck rounds in to the post";;
 shipwright*) w="the 74 is drawn from Steel's table of bodies: the bluff bow, the side leaning in over the sheer, the shrouds outside it, the capping round the bow";;
 *) continue;; esac
 "$PY" scripts/accept.py run1 $f "$p / $m" "$w" mv1.png,mv2.png; done
