#!/bin/zsh
cd /Users/augustgweon/Ships/build/staging/r405
until grep -q EACH-DONE s1.log; do sleep 5; done
./run-skip.sh order2.txt > s2.log 2>&1
echo CHAIN-DONE >> s2.log
