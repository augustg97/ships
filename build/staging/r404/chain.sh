#!/bin/zsh
cd /Users/augustgweon/Ships/build/staging/r404
until grep -q EACH-DONE s2.log; do sleep 5; done
./run-skip.sh order2.txt > s3.log 2>&1
for f in $(ls hold); do rmdir lock/$f; rm hold/$f; done
./run-skip.sh order.txt > s4.log 2>&1
echo CHAIN-DONE >> s4.log
