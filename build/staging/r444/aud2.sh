#!/bin/zsh
cd /Users/augustgweon/Ships/build/staging/r444
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
P='() => { SHIPS_BT.BT.jxOld = true; return \"jx offset unbounded\"; }'
"$PY" aud.py 8149 "[[\"v=action&bt=armada&day=8\",\"\"],[\"v=action&bt=armada&day=8\",\"$P\"],[\"v=ship\",\"\"],[\"v=ship\",\"$P\"]]" > a2.out 2> a2.err
echo done > aud2.done
