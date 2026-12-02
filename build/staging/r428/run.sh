#!/bin/zsh
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
cd /Users/augustgweon/Ships/build/staging/r428
BASE=http://localhost:8149 ONLY=action-myeongnyang,action-gravelines,action-ebb,action-neck,action-fireships,action-night,action-salamis "$PY" cap.py run1 > cap1.out 2>&1
echo done > run.done
