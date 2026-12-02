#!/bin/zsh
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
cd /Users/augustgweon/Ships/build/staging/r428
BASE=http://localhost:8149 ONLY=action-ebb "$PY" cap.py run2 > cap2.out 2>&1
echo done > run2.done
