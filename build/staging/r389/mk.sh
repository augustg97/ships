#!/bin/bash
cd /Users/augustgweon/Ships/build/staging/r389
python3 scripts/r389_rec.py vessels.head.json vessels.new.json >/dev/null && python3 scripts/r389_edit.py hull.head.js hull.new.js && node --check hull.new.js && cp hull.new.js web/js/hull.js && cp vessels.new.json web/data/vessels.json && echo made
