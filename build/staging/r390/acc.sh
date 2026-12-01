#!/bin/bash
cd /Users/augustgweon/Ships/build/staging/r390
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
grep CHANGED score0.out | while read f p m v; do case $f in
 shipwright-decks) w="the 74's berth is moved 10 m so that her jib-boom clears the ship ahead; her bowsprit, jib-boom and their ropes are Steel's; the neighbour's bow and the sea's pattern are seen from the new place";;
 shipwright*) w="the 74 has a jib-boom, a spritsail yard, bobstays, bowsprit shrouds and a martingale from Steel's tables, the jib sets on the boom, and her berth is moved 10 m so that the boom clears the ship ahead, which moves the neighbours and the sea's pattern in the frame";;
 ship-steamer) w="only the 74 at its left edge, now 10 m nearer";;
 *) continue;; esac
 "$PY" scripts/accept.py run1 $f "$p / $m" "$w" mv1.png,mv2.png,mv3.png; done
