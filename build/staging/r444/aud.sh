#!/bin/zsh
cd /Users/augustgweon/Ships/build/staging/r444
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
P='() => { SHIPS_BT.BT.jxOld = true; return \"jx offset unbounded\"; }'
"$PY" aud.py 8149 "[[\"v=action&bt=armada&day=7\",\"\"],[\"v=action&bt=armada&day=8\",\"\"],[\"v=action&bt=armada&day=9\",\"\"],[\"v=action&bt=armada&day=10\",\"\"],[\"v=action&bt=armada&day=3\",\"\"],[\"v=action&bt=armada&day=8\",\"$P\"],[\"v=ship\",\"\"]]" > a1.out 2> a1.err
echo done > aud.done
