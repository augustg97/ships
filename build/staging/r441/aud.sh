#!/bin/zsh
cd /Users/augustgweon/Ships/build/staging/r441
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
P='() => { const X = SHIPS_BT, B = X.BT; B.sepOld = B.walkOld = true; X.btGoDay(B.day); return \"sepOld placement\"; }'
"$PY" aud.py 8149 "[[\"v=action&bt=myeongnyang&day=4\",\"\"],[\"v=action&bt=myeongnyang&day=3\",\"\"],[\"v=action&bt=armada&day=8\",\"\"],[\"v=action&bt=myeongnyang&day=1\",\"$P\"],[\"v=action&bt=lepanto&day=7\",\"$P\"],[\"v=ship\",\"\"]]" > a2.out 2> a2.err
echo done > aud.done
