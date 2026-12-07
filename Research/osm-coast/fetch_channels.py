"""r470: fetch OpenStreetMap's mapped water courses and water areas over a shore patch: waterway=tidal_channel|river|stream|canal
(lines) and natural=water / waterway=riverbank (areas). marsh-raise.py keeps the marsh cells they cross as water, so a creek that
the raise must leave open runs where the creek is mapped.
  python3 fetch_channels.py OUT.json s w n e      (OpenStreetMap contributors, ODbL)"""
import json, urllib.request, urllib.parse, sys
out = sys.argv[1]; s, w, n, e = map(float, sys.argv[2:6])
b = f'({s},{w},{n},{e})'
q = (f'[out:json][timeout:180];(way{b}[waterway~"^(tidal_channel|river|stream|canal)$"];'
     f'nwr{b}[natural=water];nwr{b}[waterway=riverbank];);out geom;')
for ep in ('https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass-api.de/api/interpreter'):
    try:
        req = urllib.request.Request(ep, data=urllib.parse.urlencode({'data': q}).encode(), headers={'User-Agent': 'ships-model-research/1.0'})
        d = json.load(urllib.request.urlopen(req, timeout=200))
        d['attribution'] = 'OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright'
        json.dump(d, open(out, 'w')); print('ok', ep, len(d['elements'])); break
    except Exception as ex: print('fail', ep, ex)
