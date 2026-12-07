"""r453: does any campaign day have land within the Action's reach that the app does not draw?

The Action draws land on one disc 42 km round the day's anchor (battle.js, BT.land: radialDisc(6, 42000, ...)), and the ground
on it comes only from the patch btShoreOf picks for the day: the first of `shores` whose fine patch holds the anchor, else the
battle's own `shore`, and of that patch only its fine and wide rasters. Land inside 42 km that lies outside both is drawn as
open sea. Until r450 every day away from Gravelines was drawn so: the Armada off Fowey stood 5.3 km from Gribbin Head on an
empty sea. r450-r453 drew Cornwall, Devon, Dorset, the Isle of Wight, Sussex, Messina and Corfu, one patch at a time, each found
by reading the day by hand. This reads every day against GEBCO 2026 (15 arc seconds) on rings every 500 m to 42 km, 2 degrees
apart, and reports the nearest land no patch draws.

  python3 Research/day-reach.py [--max-km 42] [--battles web/data/battles.json]    exits 1 when any day has undrawn land within max-km of its anchor

r474 --fine-only: count land outside the day's FINE patch, whether or not its wide patch holds it. The wide patch is 150 m a
cell and not cut by OpenStreetMap's coastline, so a coast it draws has stepped edges and is laid pale over its low ground. Until
r474 the Wight patch ended at -0.95, and Hayling Island and Chichester Harbour, 23 km from 4 August's anchor, were drawn so.
This reports, for each day, the nearest land the fine patch does not draw.
"""
import json, math, sys
src = open('/Users/augustgweon/Ships/Research/sea-fetch.py').read().split('import struct')[0]
argv = sys.argv; sys.argv = [argv[0]]; G = {}; exec(src, G); sys.argv = argv
src2 = open('/Users/augustgweon/Ships/Research/sea-fetch.py').read().split('import struct')[1].split('import base64, os')[0]
exec('import struct' + src2, G); gebco = G['gebco']
MAX = float(argv[argv.index('--max-km') + 1]) if '--max-km' in argv else 42.0
FINE = '--fine-only' in argv
D = json.load(open(argv[argv.index('--battles') + 1] if '--battles' in argv else '/Users/augustgweon/Ships/web/data/battles.json'))
def shore_of(b, d):   # btShoreOf
    L = [s for s in [b.get('shore')] + (b.get('shores') or []) if s]
    for s in L:
        if s['lon0'] < d['lon'] < s['lon1'] and s['lat0'] < d['lat'] < s['lat1']: return s
    return b.get('shore')
inb = lambda B, lo, la: B is not None and B['lon0'] <= lo <= B['lon1'] and B['lat0'] <= la <= B['lat1']
bad = 0
for b in D['battles']:
    for d in b.get('campaign') or []:
        s = shore_of(b, d); W = s.get('wide') if s else None; near = None; n = 0
        for r in range(500, int(MAX * 1000) + 1, 500):
            for k in range(0, 360, 2):
                a = math.radians(k); lo = d['lon'] + r * math.sin(a) / (111320 * math.cos(math.radians(d['lat']))); la = d['lat'] + r * math.cos(a) / 111200
                if inb(s, lo, la) or (not FINE and inb(W, lo, la)): continue
                if gebco(lo, la) > 0:
                    n += 1
                    if near is None: near = (r / 1000, lo, la)
        tag = s['src'].split('/')[-1] if s else 'no patch'
        if near: bad += 1
        print(f"{b['id']:12s} {d['d'][:30]:30s} drawn on {tag:16s} " + (f"{'LAND OFF THE FINE PATCH' if FINE else 'UNDRAWN LAND'} {near[0]:.1f} km away at {near[1]:.3f} {near[2]:.3f} ({n} samples)" if near else 'all land in reach drawn'), flush=True)
print('days with undrawn land within', MAX, 'km:', bad); sys.exit(1 if bad else 0)
