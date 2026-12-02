"""r412: fetch OpenStreetMap's cliffs (the intertidal ground: natural=beach, natural=sand, natural=shoal, wetland=tidalflat) over a shore patch. osm-coast-cut.py --cliff reads them:
the grade that lowers the land behind a cut to the shore is not applied where a mapped cliff stands at that shore.
  python3 fetch_cliff.py OUT.json s w n e      (OpenStreetMap contributors, ODbL)"""
import json, urllib.request, urllib.parse, sys
out = sys.argv[1]; s, w, n, e = map(float, sys.argv[2:6])
q = f'[out:json][timeout:180];(nwr({s},{w},{n},{e})[natural~"^(beach|sand|shoal)$"];nwr({s},{w},{n},{e})[wetland=tidalflat];);out geom;'
for ep in ('https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass-api.de/api/interpreter'):
    try:
        req = urllib.request.Request(ep, data=urllib.parse.urlencode({'data': q}).encode(), headers={'User-Agent': 'ships-model-research/1.0'})
        d = json.load(urllib.request.urlopen(req, timeout=200))
        d['attribution'] = 'OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright'
        json.dump(d, open(out, 'w')); print('ok', ep, len(d['elements'])); break
    except Exception as ex: print('fail', ep, ex)
