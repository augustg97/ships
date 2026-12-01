import json
R='/Users/augustgweon/Ships/build/staging/r399/'
src=open(R+'head/battles.json').read(); d=json.loads(src)
A=[b for b in d['battles'] if b['id']=='armada'][0]
sq=lambda at,h,only,rake,sh:{"at":at,"height":h,"rig":"square","rake":rake,"shrouds":sh,"only":only}
lat=lambda at,h,rake:{"at":at,"height":h,"rig":"lateen","rake":rake,"shrouds":3,"mizzenTopsail":False}
A['hulls']={
 "queens-galleon":{"like":"carrack","name":"Queen's galleon","hull":{"year":1586,"loa":42.5,"lwl":36.5,"beam":9.75,"draught":4.3,"freeboard":3.6,"stemFineness":0.07,"sternFineness":0.14,"wlPower":2.4,"run":0.34,"sheerBow":1.2,"sheerStern":1.7,"tumblehome":0.22,"head":1,"gunDecks":1,"gunDeckCount":1,"topside":"#6b4c2a",
   "masts":[sq(0.14,0.86,3,-2,5),sq(0.50,0.97,3,1,6),lat(0.76,0.80,3),lat(0.90,0.56,5)],
   "castles":{"fore":[0.05,0.20,1],"aft":[0.56,0.995,2],"deckHM":1.75,"railHM":0.9}}},
 "english-merchantman":{"like":"carrack","name":"English armed merchantman","hull":{"year":1588,"loa":28.0,"lwl":23.5,"beam":7.0,"draught":3.1,"freeboard":2.6,"sheerBow":1.0,"sheerStern":1.2,"head":1,"topside":"#5f4a2e",
   "masts":[sq(0.13,0.84,2,-2,4),sq(0.53,0.94,2,1,5),lat(0.83,0.80,4)],
   "castles":{"fore":[0.02,0.20,1],"aft":[0.60,0.995,1],"deckHM":1.6,"railHM":0.8}}},
 "english-bark":{"like":"carrack","name":"English bark","hull":{"year":1588,"loa":19.0,"lwl":15.8,"beam":5.2,"draught":2.1,"freeboard":1.9,"sheerBow":0.8,"sheerStern":0.8,"topside":"#6a5233",
   "masts":[sq(0.16,0.82,1,-2,3),sq(0.52,0.96,2,1,4)],
   "castles":{"aft":[0.68,0.995,1],"deckHM":1.3,"railHM":0.7}}},
 "spanish-galleon":{"like":"carrack","name":"Galleon of Portugal and Castile","hull":{"year":1588,"loa":36.0,"lwl":30.5,"beam":10.7,"draught":4.8,"freeboard":4.2,"stemFineness":0.08,"sternFineness":0.16,"sheerBow":1.5,"sheerStern":2.0,"tumblehome":0.24,"head":1,"gunDecks":1,"topside":"#4c331f",
   "masts":[sq(0.14,0.86,3,-2,5),sq(0.52,0.97,3,1,6),lat(0.78,0.80,3),lat(0.91,0.56,5)],
   "castles":{"fore":[0.03,0.22,1],"aft":[0.54,0.995,2],"deckHM":1.9,"railHM":0.9}}},
 "nao":{"like":"carrack","name":"Nao of Biscay, Guipuzcoa and Andalusia","hull":{"year":1587,"loa":28.6,"lwl":24.2,"beam":8.9,"draught":4.1,"freeboard":3.6,"topside":"#5b4327"}},
 "urca":{"like":"carrack","name":"Hulk (urca)","hull":{"year":1588,"loa":30.0,"lwl":26.5,"beam":8.8,"draught":4.2,"freeboard":3.2,"wlPower":3.0,"stemFineness":0.15,"sternFineness":0.24,"stemRake":0.08,"sternRake":0.05,"sheerBow":1.2,"sheerStern":1.1,"topside":"#6f5a3a",
   "masts":[sq(0.14,0.80,2,-2,4),sq(0.54,0.90,2,1,5),lat(0.84,0.76,4)],
   "castles":{"fore":[0.02,0.17,1],"aft":[0.70,0.995,1],"deckHM":1.7,"railHM":0.8}}}}
for h in A['hulls'].values(): h['hull'].pop('gunDeckCount',None)
A['hullsProvenance']=("Every hull here is the carrack's loft with the dimensions below; its castles' stations, masts' stations and heights, freeboard and colour are CLASS figures read from no plate, and so are every yard's height, the mizens' angle and the capstan's place; all sail by the carrack's polar. "
 "queens-galleon: the Rainbow of 1586, keel 100 ft and extreme length 139 ft 6 in (Oppenheim, Administration of the Royal Navy, 1896, p. 125); beam 32 ft, the figure agreed for three like ships in 1588 (p. 128). "
 "nao: Garcia de Palacio, Instruccion nautica (1587), 400 toneles: keel 34 codos, length 51 1/3, beam 16, at 0.557 m. "
 "spanish-galleon: the same proportions at 700 toneles, by the cube root of the burthen, 1.205, with 1.5 m of length for a head (class). "
 "english-merchantman and english-bark: Borough's merchant proportion, keel two and a quarter times the beam and depth 11/24 of it (Oppenheim p. 126), at about 150 and 60 tons. urca: class, at the hulks' mean of 447 toneles (Laughton ii, 381). "
 "The fluyt stood for the English until r399; the type is of 1595.")
F0,F1=A['fleets'][:2]
F0['ships']=[["spanish-galleon",4],["nao",7],["carrack",2],["urca",4],["caravel",4],["galleass",1]]
F1['id']='queens-galleon'
F1['ships']=[["queens-galleon",5],["english-merchantman",6],["english-bark",7]]
F0['shipsProvenance']=("One ship drawn to about six of the 126 that came into the Channel. The return made at Lisbon (Laughton, State Papers relating to the Defeat of the Spanish Armada, ii, 376-382) lists by squadron: Portugal 10 galleons and 2 zabras, Castile 14 and 2 pataches, four squadrons of naos 49 (10 of them the Levant's, for which the carrack stands), hulks 23, pataches and zabras 22, galleasses of Naples 4; the 4 galleys turned back. The caravel stands for a patache or a zabra; no plate of either has been read.")
F1['shipsProvenance']=("One ship drawn to about eleven of 197 (Laughton ii, 323-331). Of the 146 whose burthen the scan's text gives, 33 are of 200 tons and over, 52 of 90 to 199 and 61 under 90; the numbers drawn are in that proportion. Laughton: 'No dependence can be placed on the tonnage'.")
for F in (F0,F1): assert sum(n for _,n in F['ships'])==F['n'],F['name']
B={b['id']:b for b in d['battles']}
import math
def up(q):
    w=math.radians(q['w']); return ((q['elon']-q['lon'])*math.cos(math.radians(q['lat']))*math.sin(w)+(q['elat']-q['lat'])*math.cos(w))>0
before={(k,i):up(q) for k,b in B.items() for i,q in enumerate(b.get('campaign') or [])}
def mv(k,i,**kw): B[k]['campaign'][i].update(kw)
mv('armada',0,elon=-4.17,elat=50.28)                    # Plymouth: it stood on Truro
mv('armada',4,elon=-1.85,elat=50.49); mv('armada',5,elon=-1.32,elat=50.54)   # to windward, as the day's text has it
mv('armada',6,lon=0.3142,lat=50.7732,elon=0.05,elat=50.66)                   # it stood on Lewes
mv('lepanto',0,lon=15.6429,lat=38.1158); mv('lepanto',2,lon=20.6143,lat=38.4045)
for i in range(4): mv('lepanto',i,elon=21.8386,elat=38.3855)
print('gauge changed:',[(k,i) for (k,i),v in before.items() if up(B[k]['campaign'][i])!=v])
print('armada holds it:',[B['armada']['campaign'][i]['d'] for i in range(13) if not up(B['armada']['campaign'][i])])
A['positionProvenance']=("Both fleets' positions are drawn for a map of the Channel and none is a fix. r399: no fleet stands on land (the English of 30 July stand at Plymouth); on 3 and 4 August the English are to windward, where the day's text and the rest of the campaign have them.")
out=json.dumps(d,ensure_ascii=('\\u' in src),separators=(',',':'))
open(R+'tree/data/battles.json','w').write(out)
