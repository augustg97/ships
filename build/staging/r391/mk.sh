#!/bin/bash
cd /Users/augustgweon/Ships/build/staging/r391
python3 scripts/r391_rec.py vessels.head.json vessels.new.json && python3 scripts/r391_edit.py hull.head.js hull.new.js sw.head.js sw.new.js && node --check hull.new.js && node --check sw.new.js && cp hull.new.js web/js/hull.js && cp sw.new.js web/js/shipwright.js && cp vessels.new.json web/data/vessels.json && echo made
