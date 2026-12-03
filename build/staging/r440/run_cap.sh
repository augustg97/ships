#!/bin/zsh
cd /Users/augustgweon/Ships/build/staging/r440
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
BASE=http://localhost:8149 ONLY=action-night EXTRA= "$PY" cap.py after > capafter.out 2>&1
echo done > after.done
