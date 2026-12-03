import json
p='/Users/augustgweon/Ships/web/data/battles.json'; raw=open(p,encoding='utf-8').read()
b=json.loads(raw)
dump=lambda o: json.dumps(o,separators=(",",":"),ensure_ascii=False)
assert dump(b)==raw.rstrip('\n'), 'round trip differs'
a=[x for x in b['battles'] if x['id']=='armada'][0]
d=a['campaign'][8]; assert d['d']=='7 Aug' and d['anc']==[0,1]
# insert moor right after anc
nd={}
for k,v in d.items():
    nd[k]=v
    if k=='anc': nd['moor']=[0]
a['campaign'][8]=nd
A=a['anchoring']
A['moorProvenance']=("On 7 August the Armada rides moored on two anchors, and swings round her hawse when the tide turns. "
 "The Calendar of State Papers, Spain, vol. 4, has it from an Armada narrative: “On Sunday, the 7th, the wind freshened, the current also running strongly, and each of our ships put out two anchors.” "
 "It does not say how the second anchor was laid. The model lays it as Falconer's Universal Dictionary of the Marine (1769, MOORING) gives the practice in a tideway: "
 "“it is usual to carry one anchor out towards the flood, and another towards the ebb, particularly where there is little room to range about.” "
 "Moored so, a ship lies with her hawse between her two anchors, each cable veered to the scope above, and on the turn of the tide she rides to the other cable. "
 "She then swings through a circle her own length in radius round her hawse, where a ship on one anchor swings round the anchor at the length of her cable as well. "
 "The model holds her hawse at the point between the anchors; in fact the slack of the cable she is not riding to lets it range a few metres. "
 "On 6 August the same narrative has the Armada only dropping anchor, so the model has each ship ride to one. No account of 6 or 7 August records the English anchoring on more than one.")
A['contested']=("The ratio of cable to depth is not recorded for either battle. "
 "How the Armada laid its second anchor on 7 August is not recorded. If both anchors were laid ahead, up the stream, to hold against the wind and current together, "
 "she swung round them at the length of her cables when the flood made at about half past nine that night, as on one anchor, and the model's moor understates her swing. "
 "As the fleet cut its cables after the fireships, the galleass San Lorenzo, Moncada's flagship, fouled her rudder on the anchor of the galleass Patrona (Calendar of State Papers, Spain, vol. 4). "
 "That is the one fouling at Calais the record gives, and it happened under way, not in the swing.")
out=dump(b)
open(p,'w',encoding='utf-8').write(out+('\n' if raw.endswith('\n') else ''))
print('ok', len(out)-len(raw.rstrip('\n')))
