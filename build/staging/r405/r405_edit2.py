# r405 second pass: chip words trimmed to the hour (full quotation moved into src), then two quotations made literal. Run after r405_edit.py.
import json
P='web/data/battles.json'; s=open(P,encoding='utf-8').read()
for a,b in [('“At nine of the clock we gave them fight','“At nine of the [clock] we gave them fight'),
            ('morning we fetched near unto them','morning we feat [fetched] near unto them')]:
    assert s.count(a)==1,(a,s.count(a)); s=s.replace(a,b)
open(P,'w',encoding='utf-8').write(s); print('ok')
