#!/bin/bash
cd /Users/augustgweon/Ships/build/staging/r384
(cd proofB && nohup python3 -m http.server 8152 >/dev/null 2>&1 &)
(cd proofD && nohup python3 -m http.server 8153 >/dev/null 2>&1 &)
sleep 2
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
AUDIT_URL=http://localhost:8152 "$PY" ../r365/r365_run_audit.py > proofB.out 2> proofB.err
AUDIT_URL=http://localhost:8153 "$PY" ../r365/r365_run_audit.py > proofD.out 2> proofD.err
echo done > proof.done
