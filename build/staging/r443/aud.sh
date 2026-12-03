#!/bin/zsh
cd /Users/augustgweon/Ships/build/staging/r443
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
P='() => { SHIPS_BT.BT.ceilLow = 1; return \"ceiling 1 m low\"; }'
S=$(python3 -c "import json;print(json.dumps(open('plant_side.js').read())[1:-1])")
"$PY" aud.py 8149 "[[\"v=action&bt=myeongnyang&day=3\",\"$P\"],[\"v=action&bt=armada&day=8\",\"$S\"],[\"v=action&bt=armada&day=8\",\"\"]]" > a2.out 2> a2.err
echo done > aud2.done
