"""r468: fetch OpenStreetMap's saltmarsh (wetland=saltmarsh, and natural=wetland areas tagged so) over a shore patch.
coast-field.py --marsh reads them: the Action draws the bank of joined water (a lagoon, a creek) as marsh where it is mapped.
  python3 fetch_marsh.py OUT.json s w n e      (OpenStreetMap contributors, ODbL)"""
import json, urllib.request, urllib.parse, sys
out = sys.argv[1]; s, w, n, e = map(float, sys.argv[2:6])
q = f'[out:json][timeout:180];(nwr({s},{w},{n},{e})[wetland=saltmarsh];);out geom;'
for ep in ('https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass-api.de/api/interpreter'):
    try:
        req = urllib.request.Request(ep, data=urllib.parse.urlencode({'data': q}).encode(), headers={'User-Agent': 'ships-model-research/1.0'})
        d = json.load(urllib.request.urlopen(req, timeout=200))
        d['attribution'] = 'OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright'
        json.dump(d, open(out, 'w')); print('ok', ep, len(d['elements'])); break
    except Exception as ex: print('fail', ep, ex)
