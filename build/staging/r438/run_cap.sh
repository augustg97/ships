#!/bin/zsh
cd /Users/augustgweon/Ships/build/staging/r438
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
BASE=http://localhost:8149 ONLY=action,action-salamis,board-salamis,action-gravelines,action-night,action-fireships,action-lepanto,action-lepanto-south,action-myeongnyang,action-neck,action-ebb EXTRA= "$PY" cap.py after > capafter.out 2>&1
echo done > after.done
