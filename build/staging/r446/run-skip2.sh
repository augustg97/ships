#!/bin/zsh
cd /Users/augustgweon/Ships/build/staging/r446
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
for f in $(cat $1); do
  [ -e ${OUT:-run1}/$f.png -o -e lock2/$f ] && continue; mkdir -p lock2/$f; echo "$(date +%T) $f"
  ONLY=$f "$PY" cap.py ${OUT:-run1} > logs/c2-$f.log 2>&1 || echo "  FAILED $f"
done
echo "EACH-DONE $(date +%T)"
