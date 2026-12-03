"""r449: the smallest move of a day's anchor that puts every ship on GEBCO water, with a margin.

Reads the stations Research/day-land.py wrote (out.json). The stations are in the day's own frame (+x west, +z north) and do not
depend on the anchor's lon/lat on a day outside the battle's shore patch, so the move can be searched offline. Offsets are tried on
a 100 m grid out to --reach metres, nearest first; the first at which every ship stands --margin metres from GEBCO land wins.

  "$PY" Research/day-float.py <day-land.json> armada:6 lepanto:0 lepanto:1 [--margin 500] [--reach 15000]
"""
import json, math, sys
args = [a for a in sys.argv[1:] if not a.startswith('--')]; opt = dict(a[2:].split('=') for a in sys.argv[1:] if a.startswith('--'))
M = float(opt.get('margin', 500)); REACH = float(opt.get('reach', 15000))
src = open('/Users/augustgweon/Ships/Research/sea-fetch.py').read().split('import base64, os')[0]
argv = sys.argv; sys.argv = [argv[0]]; G = {}; exec(src, G); sys.argv = argv; gebco = G['gebco']
R = json.load(open(args[0]))
def ll(lon0, lat0, x, z): return lon0 - x / (111320 * math.cos(math.radians(lat0))), lat0 + z / 111200
RING = [(M * math.cos(a * math.pi / 8), M * math.sin(a * math.pi / 8)) for a in range(16)] + [(0, 0)]
def dry(lon0, lat0, pts):
    for x, z in pts:
        for dx, dz in RING:
            if gebco(*ll(lon0, lat0, x + dx, z + dz)) > 0: return True
    return False
for spec in args[1:]:
    bid, i = spec.split(':'); d = R[bid]['days'][int(i)]
    pts = [(s[1], s[2]) for s in d['ships']]
    offs = sorted(((e, n) for e in range(-int(REACH), int(REACH) + 1, 100) for n in range(-int(REACH), int(REACH) + 1, 100)
                   if math.hypot(e, n) <= REACH), key=lambda t: math.hypot(*t))
    for e, n in offs:
        lon = d['lon'] + e / (111320 * math.cos(math.radians(d['lat']))); lat = d['lat'] + n / 111200
        if not dry(lon, lat, pts):
            print(json.dumps({'battle': bid, 'day': int(i), 'd': d['d'], 'from': [d['lon'], d['lat']], 'to': [round(lon, 4), round(lat, 4)],
                              'east_m': e, 'north_m': n, 'moved_m': round(math.hypot(e, n))}), flush=True)
            break
    else:
        print(json.dumps({'battle': bid, 'day': int(i), 'd': d['d'], 'none_within_m': REACH}), flush=True)
