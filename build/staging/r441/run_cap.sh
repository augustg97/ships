#!/bin/zsh
cd /Users/augustgweon/Ships/build/staging/r441
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
BASE=http://localhost:8149 ONLY=action-myeongnyang,action-neck EXTRA= "$PY" cap.py after > capafter.out 2>&1
"$PY" score.py action-myeongnyang action-neck > score.out 2>&1
echo done > after.done
