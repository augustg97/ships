#!/bin/zsh
cd /Users/augustgweon/Ships/build/staging/r403
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
for f in $(cat $1); do
  [ -e ${OUT:-run1}/$f.png -o -e lock/$f ] && continue; mkdir -p lock/$f; echo "$(date +%T) $f"
  ONLY=$f "$PY" ../r400/scripts/cap400.py ${OUT:-run1} > logs/cap-$f.log 2>&1 || echo "  FAILED $f"
done
echo "EACH-DONE $(date +%T)"
