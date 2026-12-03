cd /Users/augustgweon/Ships
ONLY=action,action-lizard,action-portland,action-corfu,action-lepanto,action-lepanto-south EXTRA='w-lev2|/?frozen=1#v=action&bt=armada&day=6&ct=0.33,50.80&cb=180&cd=3500&ch=35;w-beachy2|/?frozen=1#v=action&bt=armada&day=6&cb=160&cd=6000&ch=12;w-messina2|/?frozen=1#v=action&bt=lepanto&day=0&cb=180&cd=6000&ch=12' "/Users/augustgweon/Modeling Studio/.venv/bin/python" build/staging/r453/cap.py build/staging/r453/cap3 > build/staging/r453/cap3.log 2>&1
"/Users/augustgweon/Modeling Studio/.venv/bin/python" build/staging/r452/score.py build/staging/r453/cap3 build/staging/r453/diff > build/staging/r453/score.out 2>&1
echo done > build/staging/r453/chain2.done
