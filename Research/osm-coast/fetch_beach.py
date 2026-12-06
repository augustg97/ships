"""r458: fetch OpenStreetMap's beaches (natural=beach and natural=shingle, areas) over a shore patch. coast-field.py --beach reads them:
the Action lays sand and shingle where they are mapped, in place of one drawn width per coast.
  python3 fetch_beach.py OUT.json s w n e      (OpenStreetMap contributors, ODbL)"""
import json, urllib.request, urllib.parse, sys
out = sys.argv[1]; s, w, n, e = map(float, sys.argv[2:6])
q = f'[out:json][timeout:180];(nwr({s},{w},{n},{e})[natural=beach];nwr({s},{w},{n},{e})[natural=shingle];);out geom;'
for ep in ('https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass-api.de/api/interpreter'):
    try:
        req = urllib.request.Request(ep, data=urllib.parse.urlencode({'data': q}).encode(), headers={'User-Agent': 'ships-model-research/1.0'})
        d = json.load(urllib.request.urlopen(req, timeout=200))
        d['attribution'] = 'OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright'
        json.dump(d, open(out, 'w')); print('ok', ep, len(d['elements'])); break
    except Exception as ex: print('fail', ep, ex)
