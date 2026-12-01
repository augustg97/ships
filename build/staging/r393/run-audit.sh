#!/bin/bash
cd /Users/augustgweon/Ships/build/staging/r393
PY="/Users/augustgweon/Modeling Studio/.venv/bin/python"
AUDIT_URL=${2:-http://localhost:8149} "$PY" ../r365/r365_run_audit.py > $1.out 2> $1.err; echo rc $? >> $1.err
