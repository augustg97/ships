#!/bin/zsh
cd /Users/augustgweon/Ships/build/staging/r442
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
BASE=http://localhost:8149 ONLY=action-myeongnyang,action-neck,action-ebb EXTRA= "$PY" cap.py after > capafter.out 2>&1
"$PY" score.py action-myeongnyang action-neck action-ebb > score.out 2>&1
echo done > after.done
