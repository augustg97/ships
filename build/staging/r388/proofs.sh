#!/bin/bash
cd /Users/augustgweon/Ships/build/staging/r388
for x in C:8152 D:8153 B:8154; do n=${x%%:*}; p=${x##*:}; (cd proof$n && exec python3 -m http.server $p >/dev/null 2>&1) & s=$!
sleep 1; ./run-audit.sh proof$n http://localhost:$p; kill $s 2>/dev/null; done
echo done > proof.done
