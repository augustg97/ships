#!/bin/zsh
# bis.sh <commit> <tag> <port>: map-floor at that commit's code and JSON, current binaries
cd /Users/augustgweon/Ships/build/staging/r446
C=$1; D=w$2; rm -rf $D; mkdir -p $D/data
(cd ~/Ships && git archive $C web/js web/css web/index.html web/shaders) | tar -x -C $D --strip-components=1
for f in ~/Ships/web/*; do b=$(basename $f); [ -e $D/$b ] || ln -s $f $D/$b; done
(cd ~/Ships && git ls-tree --name-only $C web/data/ | grep '\.json$') | while read p; do (cd ~/Ships && git show $C:$p) > $D/data/$(basename $p); done
for f in ~/Ships/web/data/*; do b=$(basename $f); [ -e $D/data/$b ] || ln -s $f $D/data/$b; done
python3 ../r400/scripts/serve.py "$PWD/$D" $3 > serve$3.log 2>&1 &
SP=$!; sleep 1
mkdir -p bis$2; ONLY=map-floor BASE=http://localhost:$3 "/Users/augustgweon/Modeling Studio/.venv/bin/python" cap.py bis$2 > logs/bis$2.log 2>&1
kill $SP
"/Users/augustgweon/Modeling Studio/.venv/bin/python" score.py bis$2 diff-bis 2>&1 | grep -v thresholds > bis$2.score
echo done > bis$2.done
