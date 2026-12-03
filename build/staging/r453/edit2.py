import json
q='web/data/battles.json'; d=json.loads(open(q).read())
a=[b for b in d['battles'] if b['id']=='armada'][0]; L=[b for b in d['battles'] if b['id']=='lepanto'][0]
def rep(o,k,old,new):
    assert o[k].count(old)==1,(k,old); o[k]=o[k].replace(old,new)
be=a['shores'][4]; me,co=L['shores']
rep(be,'provenance',"when it lay becalmed off Beachy Head and Eastbourne","a day without action, when it lay off Beachy Head and Eastbourne")
rep(be,'provenance',"Eastbourne, Bexhill and Hastings stand where in 1588 there were fishing villages and open shore","Eastbourne and Bexhill, villages in 1588, are drawn as the towns they grew into in the 19th century")
rep(me,'provenance',"The patch has no bathymetry, so the strait, about 80 to 250 m deep in its narrows, is drawn at the bake's floor.","The patch has no bathymetry, so the strait's water is drawn at the bake's floor.")
rep(co,'provenance',"the lagoon of Butrint and the Kalamas and Pavla marshes on the mainland, which OSM's coastline encloses as land","on the mainland the lake of Butrint and the Vivari channel (about 2,500 ha) and the Kalamas delta (about 950 ha); on Corfu the lagoons of Korission and Antinioti and the salt pans at Lefkimmi. OSM's coastline encloses each of them as land")
open(q,'w').write(json.dumps(d,separators=(',',':'),ensure_ascii=False))
p='web/js/battle.js'; s=open(p).read()
old="""olive groves and cypress on
     the lower ground (the large Venetian plantings came after 1571, so this colour is the island's later look, stated), pale"""
assert s.count(old)==1
s=s.replace(old,"""olive groves and cypress on
     the lower ground, pale"""); open(p,'w').write(s)
print('ok')
