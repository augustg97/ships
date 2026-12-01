#!/bin/bash
cd /Users/augustgweon/Ships/build/staging/r389
./run-audit.sh a2 http://localhost:8149
for x in D:8153 C:8152 B:8154; do n=${x%%:*}; p=${x##*:}; (cd proof$n && exec python3 -m http.server $p >/dev/null 2>&1) & s=$!
sleep 1; ./run-audit.sh proof$n http://localhost:$p; kill $s 2>/dev/null; done
echo done > proof.done
