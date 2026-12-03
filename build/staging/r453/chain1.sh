cd /Users/augustgweon/Ships
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
"$PY" build/staging/r453/probe.py 8150 build/staging/r453/old.json > build/staging/r453/probe-old.log 2>&1
"$PY" build/staging/r453/probe.py 8149 build/staging/r453/new.json > build/staging/r453/probe-new.log 2>&1
"$PY" build/staging/r453/audit3.py > build/staging/r453/a1.out 2> build/staging/r453/a1.err
echo done > build/staging/r453/chain1.done
