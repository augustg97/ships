import json, urllib.request, urllib.parse, sys, time
B={'myeongnyang':(34.38,126.10,34.72,126.60),'gravelines':(50.85,1.55,51.15,2.55),'lepanto':(38.05,20.95,38.48,21.65),'salamis':(37.84,23.40,38.08,23.80)}
out=sys.argv[1]
for name,(s,w,n,e) in B.items():
  q=f'[out:json][timeout:180];way({s},{w},{n},{e})[natural=coastline];out tags geom;'
  for ep in ('https://maps.mail.ru/osm/tools/overpass/api/interpreter','https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter'):
    try:
      req=urllib.request.Request(ep,data=urllib.parse.urlencode({'data':q}).encode(),headers={'User-Agent':'ships-model-research/1.0'})
      d=json.load(urllib.request.urlopen(req,timeout=200)); json.dump(d,open(f'{out}/coast-{name}.json','w')); print('ok',name,ep,len(d['elements']),flush=True); break
    except Exception as ex: print('fail',name,ep,ex,flush=True)
