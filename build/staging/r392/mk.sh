#!/bin/bash
cd /Users/augustgweon/Ships/build/staging/r392
python3 scripts/r392_rec.py vessels.head.json vessels.new.json && python3 scripts/r392_edit.py hull.head.js hull.new.js && node --check hull.new.js && cp hull.new.js web/js/hull.js && cp vessels.new.json web/data/vessels.json && echo made
