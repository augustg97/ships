#!/bin/bash
cd /Users/augustgweon/Ships/build/staging/r387
./run-audit.sh p2 http://localhost:8150
for x in B:8152 D:8154; do n=${x%%:*}; p=${x##*:}; (cd proof$n && exec python3 -m http.server $p >/dev/null 2>&1) &
sleep 1; ./run-audit.sh proof$n http://localhost:$p; kill %% 2>/dev/null; done
echo done > proof.done
