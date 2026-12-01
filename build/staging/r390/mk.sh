#!/bin/bash
cd /Users/augustgweon/Ships/build/staging/r390
python3 scripts/r390_rec.py vessels.head.json vessels.new.json >/dev/null && (cd scripts && python3 r390_edit.py ../hull.head.js ../hull.new.js) && node --check hull.new.js && cp hull.new.js web/js/hull.js && cp vessels.new.json web/data/vessels.json && echo made
