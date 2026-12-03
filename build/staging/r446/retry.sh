#!/bin/zsh
# r446: capture every frame of order.txt that run1 lacks, one process each, with cap.py's 240 s screenshot and 300 s ready waits
cd /Users/augustgweon/Ships/build/staging/r446
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
for f in $(cat order.txt); do
  [ -e run1/$f.png ] && continue; echo "$(date +%T) $f"
  ONLY=$f "$PY" cap.py run1 > logs/retry-$f.log 2>&1 || echo "  FAILED $f"
done
echo "RETRY-DONE $(date +%T)"
