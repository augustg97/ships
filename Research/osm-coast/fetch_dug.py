import json, urllib.request, urllib.parse, sys
s,w,n,e=50.85,1.55,51.15,2.55
bb=f'({s},{w},{n},{e})'
q=f'''[out:json][timeout:180];
(
 nwr{bb}[landuse~"^(harbour|port)$"];
 nwr{bb}[industrial=port];
 nwr{bb}[harbour];
 nwr{bb}[waterway~"^(canal|dock|lock)$"];
 nwr{bb}[water~"^(dock|harbour|canal|basin|lock|reservoir)$"];
 nwr{bb}[man_made~"^(pier|breakwater|groyne|quay)$"];

);
out geom;'''
for ep in ('https://maps.mail.ru/osm/tools/overpass/api/interpreter','https://overpass-api.de/api/interpreter'):
  try:
    req=urllib.request.Request(ep,data=urllib.parse.urlencode({'data':q}).encode(),headers={'User-Agent':'ships-model-research/1.0'})
    d=json.load(urllib.request.urlopen(req,timeout=200)); json.dump(d,open(sys.argv[1],'w')); print('ok',ep,len(d['elements'])); break
  except Exception as ex: print('fail',ep,ex)
