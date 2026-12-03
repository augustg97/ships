#!/bin/zsh
cd /Users/augustgweon/Ships/build/staging/r440
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
"$PY" aud.py 8149 '[["v=action&bt=armada&day=7",""],["v=action&bt=armada&day=8",""],["v=action&bt=armada&day=9",""],["v=action&bt=myeongnyang&day=4",""],["v=action&bt=armada&day=8","() => { SHIPS_BT.BT.roomOld = true; SHIPS_BT.btGoDay(SHIPS_BT.BT.day); return \"roomOld placement\"; }"],["v=action&bt=armada&day=7","() => { SHIPS_BT.BT.roomOld = true; SHIPS_BT.btGoDay(SHIPS_BT.BT.day); return \"roomOld placement\"; }"],["v=ship",""]]' > a1.out 2> a1.err
echo done > aud.done
