#!/bin/zsh
cd /Users/augustgweon/Ships/build/staging/r385
while [ ! -s proof.done ]; do sleep 3; done
./run-each.sh order.txt > each1.out 2>&1
