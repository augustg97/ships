#!/usr/bin/env python3
"""r446: rebuild the modern ports' card rows in web/data/ports.json with build_data's own functions, matched one to one
in the index's order by name and position; nothing else in the file changes."""
import json, sys, importlib.util
sys.path.insert(0, '/Users/augustgweon/Ships/build')
spec = importlib.util.spec_from_file_location('bd', '/Users/augustgweon/Ships/build/build_data.py'); bd = importlib.util.module_from_spec(spec); spec.loader.exec_module(bd)
W = sys.argv[1]
raw = open(W, encoding='utf-8').read(); P = json.loads(raw)
L = P['ports'] if isinstance(P, dict) else P
built = [x for x in bd.build_ports() if x.get('kind') == 'modern']
mod = [x for x in L if x.get('kind') == 'modern']
assert len(built) == len(mod), (len(built), len(mod))
for a, b in zip(mod, built):
    assert a['name'] == b['name'] and abs(a['lon'] - b['lon']) < 1e-9 and abs(a['lat'] - b['lat']) < 1e-9, (a['name'], b['name'])
    a['rows'] = b['rows']
for sep in ((',', ':'), (', ', ': ')):
    if json.dumps(json.loads(raw), ensure_ascii=False, separators=sep) == raw.rstrip('\n'): break
else: sep = None
out = json.dumps(P, ensure_ascii=False, separators=sep) if sep else json.dumps(P, ensure_ascii=False, indent=1)
open(W, 'w', encoding='utf-8').write(out + ('\n' if raw.endswith('\n') else ''))
print('patched', len(mod), 'sep', sep)
