import json
R='/Users/augustgweon/Ships/'
t=open(R+'build/staging/r382/vessels.before.json').read(); d=json.loads(t)
v=[x for x in d['vessels'] if x['id']=='ship-of-the-line'][0]; h=v['hull']
h['guns']={'tiers':[{'lb':32,'lenM':2.8956},{'lb':18,'lenM':2.7432}],'islands':{'lb':9,'lenM':2.5654},
 'provenance':"RECORDED, r382: William Falconer, An Universal Dictionary of the Marine (1769; build/staging/r172/falconer.txt). RATE: 'Ships of the third rate carry from 64 to 80 cannon, which are 32, 18, and 9 pounders', and of those of 74 and 70 guns, 'their quarter-deck and fore-castle' carry 9 pounders. CANNON, 'Length and weight of iron guns used in the sea-service, according to the mensuration in 1753': 32-pounder 9 ft 6 in, 53 cwt 3 qr 23 lb; 18-pounder 9 ft 0 in, 41 cwt 1 qr 8 lb; 9-pounder 8 ft 5 in, 23 cwt 2 qr 2 lb. The bore is derived: Muller (1768) gives a 9 lb ball as 4 in across, weights as the cubes of diameters, and the bore as 21/20 of the shot, which makes the bores 6.41, 5.29 and 4.20 in. CHECK by weight: the barrel turned to Armstrong's rule, bored, with its trunnions, in cast iron of 7,425 oz to the cubic foot (Muller's table), weighs 2,067 kg against Falconer's 2,099 for the 18-pounder and 1,197 against 1,195 for the 9-pounder.",
 'contested':"The 32-pounder drawn by the same rule weighs 3,254 kg against Falconer's 2,741: its metal is thicker than the gun's by about a tenth. Robins, whom Falconer quotes in the same article, says that the 32-pounders had less metal in proportion to their shot than the smaller guns; the rule has one proportion for all. The quarterdeck's 9-pounder: 8 ft 5 in is Falconer's one length; Muller gives Armstrong's 9-pounder as 7 ft, and the Navy had 9-pounders of several lengths. Steel (1822, Folio XIX, leaf 523) gives a 74's gun deck 'Weight of metal intended to carry, pounders, 36', where Falconer gives 32 for the ships of the rate; 32 is drawn. Carronades are not drawn."}
gc=h['gunCarriage']; a="NOT DRAWN: the breechings, the gun tackles and their ring-bolts, the cap-squares."
assert gc['provenance'].count(a)==1
gc['provenance']=gc['provenance'].replace(a,"DRAWN in r382: the breechings, the gun tackles with their blocks, bolts and falls, and the cap-squares (Steel 1794, GUN-TACKLES; Falconer, BREECHING and CANNON pl. VII). NOT DRAWN: the train tackles, the quoin's handle, the muzzle lashing.")
q=json.dumps(json.loads(open(R+'build/staging/r382/vessels.before.json').read())['vessels'][0]) # noqa
old=[x for x in json.loads(t)['vessels'] if x['id']=='ship-of-the-line'][0]['hull']['gunCarriage']['provenance']
a=json.dumps(old,ensure_ascii=False)
if t.count(a)!=1: a=json.dumps(old)
assert t.count(a)==1
enc=lambda o: json.dumps(o,ensure_ascii=False)
t=t.replace(a,enc(gc['provenance']))
i=t.index('"tierPorts"'); assert t.count('"tierPorts"')==1
rec=json.dumps(h['guns'],ensure_ascii=False,indent=2).replace('\n','\n        ')
t=t[:i]+'"guns": '+rec+',\n        '+t[i:]
n=json.loads(t); assert [x for x in n['vessels'] if x['id']=='ship-of-the-line'][0]['hull']['guns']==h['guns']
open(R+'web/data/vessels.json','w').write(t)
