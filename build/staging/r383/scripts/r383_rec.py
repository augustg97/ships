import json
R='/Users/augustgweon/Ships/'; src=open(R+'build/staging/r383/vessels.before.json').read()
a='"oarBanks": 3,'
i=src.index('"id": "trireme"'); j=src.index(a,i); assert 0<j-i<40000
pad=src[src.rfind('\n',0,j)+1:j]
v=('"skidBoat": false,\n'+pad+'"skidBoatProvenance": "NO BOAT (r383). The Athenian naval inventories (IG II² 1604-1632) list a trireme\'s wooden and hanging gear: 170 oars with 30 spares, two steering oars, two ladders, three poles, masts, yards, the sail, undergirding cables, ropes, side screens and anchors. No boat is in the list. This is the inventory argument r179 used for the windlass. The model had drawn a class boat 6 m long on the deck amidships.",\n'+pad)
src=src[:j]+v+src[j:]; json.loads(src)
open(R+'web/data/vessels.json','w').write(src)
