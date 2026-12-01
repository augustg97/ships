#!/bin/bash
cd /Users/augustgweon/Ships/build/staging/r388
python3 scripts/r388_rec.py vessels.head.json vessels.new.json && python3 scripts/r388_edit.py hull.head.js hull.new.js && cp hull.new.js web/js/hull.js && cp vessels.new.json web/data/vessels.json && node scripts/half.js web | tail -9 && node ../r387/scripts/clash_s.js web furled 2>/dev/null > clash1.txt; grep -c rail/Rail clash1.txt; grep '^shroud' clash1.txt | grep -v top/Top; tail -1 clash1.txt
