#!/usr/bin/env python3
"""r469: THE SALTMARSH OSM MAPS SEAWARD OF ITS COASTLINE, RAISED OUT OF THE SEA. Rewrites a cut shore patch in place.

OSM's coastline is mean high water springs (r413). Saltmarsh grows below it, on the platform the tide floods only at spring high
water, so OSM maps much of it seaward of the line: in the western Solent the coastline runs along the sea walls at Keyhaven and
Lymington and the marshes lie outside them, and at Corfu along the Kalamas delta's front. osm-coast-cut.py cut every cell seaward of
the line to the sea and floored it at -8 m, so r468's marsh field found 11,963 of the Wight patch's marsh cells and 2,117 of Corfu's
under open water, and the Action drew the Solent's marshes as sea (r468 wit/keyhaven-sm.png).

This lifts every water cell whose centre lies inside a mapped wetland=saltmarsh area (the inside test of marsh-field.py, the same
4x supersampled polygon fill) to --level metres above mean sea level, the height of a marsh platform: a saltmarsh surface stands
between mean high water neaps and springs (Allen 2000, 'Morphodynamics of Holocene salt marshes', Quaternary Science Reviews 19).
--level is a stated default per patch, not a survey of any marsh. Land cells are not touched, the B byte is not touched, and no
other cell changes. Run it after cliff-steepen.py and before coast-field.py, whose --marsh then puts the waterline on the marsh's
seaward edge.

  python3 Research/marsh-raise.py PATCH.png MARSH.json.gz OUT.png --level 0.8 --lon0 .. --lat0 .. --lon1 .. --lat1 ..
"""
import argparse, gzip, json, importlib.util, os
from collections import deque
import numpy as np
from PIL import Image

spec = importlib.util.spec_from_file_location('coast_field', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'coast-field.py'))
cf = importlib.util.module_from_spec(spec); spec.loader.exec_module(cf)


def sea_of(w):
    """water 4-connected to the patch's edge, as battle.js closeBasins floods it"""
    H, W = w.shape; seen = np.zeros_like(w); q = deque()
    for y, x in [(0, x) for x in range(W)] + [(H - 1, x) for x in range(W)] + [(y, 0) for y in range(H)] + [(y, W - 1) for y in range(H)]:
        if w[y, x] and not seen[y, x]: seen[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for yy, xx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= yy < H and 0 <= xx < W and w[yy, xx] and not seen[yy, xx]: seen[yy, xx] = True; q.append((yy, xx))
    return seen


def label4(m):
    H, W = m.shape; lab = np.zeros(m.shape, np.int64); n = 0
    for y0, x0 in zip(*np.nonzero(m)):
        if lab[y0, x0]: continue
        n += 1; lab[y0, x0] = n; q = deque([(y0, x0)])
        while q:
            y, x = q.popleft()
            for yy, xx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if 0 <= yy < H and 0 <= xx < W and m[yy, xx] and not lab[yy, xx]: lab[yy, xx] = n; q.append((yy, xx))
    return lab


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('patch'); ap.add_argument('marsh'); ap.add_argument('out')
    for k in ('lon0', 'lat0', 'lon1', 'lat1'): ap.add_argument('--' + k, type=float, required=True)
    ap.add_argument('--level', type=float, required=True, help='the marsh platform, metres above mean sea level (a stated default)')
    a = ap.parse_args()
    assert 0 < a.level < 3, a.level
    im = Image.open(a.patch); mode = im.mode
    px = np.asarray(im.convert('RGB')).astype(np.int64)
    e = (px[..., 0] * 256 + px[..., 1]) / 65535 * 20000 - 11000
    ms = gzip.open(a.marsh, 'rt') if a.marsh.endswith('.gz') else open(a.marsh)
    areas, skipped = cf.rings_of(json.load(ms)['elements'])
    mf = cf.beach_field(e.shape, areas, a.lon0, a.lat0, a.lon1, a.lat1)
    up = (mf > 0) & (e <= 0)
    # A marsh mapped on both banks of a channel narrower than a cell closes it: the River Otter's mouth, the Chalikiopoulos lagoon's
    # at Corfu, the Christchurch rivers behind Stanpit Marsh and the upper channels of Langstone Harbour were shut off from the sea,
    # and the page (battle.js closeBasins) raises water not 4-connected to the patch's edge to land (r469 basins.py: 643 cells on
    # the Wight patch). Every water body the raise shuts off gets back the shortest 4-connected channel through raised cells to the
    # sea, a cell wide: a creek through the marsh.
    H, W = e.shape
    closed0 = ~sea_of(e <= 0)
    wet = (e <= 0) & ~up
    sea1 = sea_of(wet)
    shut = wet & ~sea1 & ~closed0
    reopened = 0
    if shut.any():
        # breadth-first from the open sea through raised cells and shut water (a body may reach the sea only through another);
        # each body's channel runs back from its own cell nearest the sea, and only raised cells on it are reopened
        dist = np.full(H * W, -1, np.int64); par = np.full(H * W, -1, np.int64); q = deque()
        pas = (up | shut).ravel(); upf = up.ravel(); s1 = sea1.ravel()
        for i in np.flatnonzero(s1):
            y, x = divmod(int(i), W)
            for j in ((i - W) if y > 0 else -1, (i + W) if y < H - 1 else -1, (i - 1) if x > 0 else -1, (i + 1) if x < W - 1 else -1):
                if j >= 0 and pas[j] and dist[j] < 0: dist[j] = 1; par[j] = -1; q.append(j)
        while q:
            i = q.popleft(); y, x = divmod(i, W)
            for j in ((i - W) if y > 0 else -1, (i + W) if y < H - 1 else -1, (i - 1) if x > 0 else -1, (i + 1) if x < W - 1 else -1):
                if j >= 0 and pas[j] and dist[j] < 0: dist[j] = dist[i] + 1; par[j] = i; q.append(j)
        comp = label4(shut)
        cf_ = comp.ravel(); best = {}
        for i in np.flatnonzero(shut.ravel()):
            c = cf_[i]
            if dist[i] > 0 and (c not in best or dist[i] < dist[best[c]]): best[c] = int(i)
        upr = up.ravel()
        for c, j in best.items():
            while j >= 0:
                if upr[j]: upr[j] = False; reopened += 1
                j = par[j]
        up = upr.reshape(H, W)
        left = (e <= 0) & ~up & ~sea_of((e <= 0) & ~up) & ~closed0
        print(f'  {int(comp.max())} water bodies the raise shut off, {len(best)} reopened through {reopened} cells; still shut: {int(left.sum())}')
        assert not left.any()
    v = int(np.clip(np.round((a.level + 11000) / 20000 * 65535), 0, 65535))
    o = np.asarray(im.convert(mode if mode in ('RGB', 'RGBA') else 'RGB')).copy()
    o[up, 0] = v >> 8; o[up, 1] = v & 255
    Image.fromarray(o).save(a.out, optimize=True)
    hv = (v / 65535 * 20000 - 11000)
    print(a.out, json.dumps({'areas': len(areas), 'skipped': skipped, 'raised': int(up.sum()), 'reopened': reopened, 'level': round(hv, 3),
                             'from': {'min': round(float(e[up].min()), 2), 'max': round(float(e[up].max()), 2)} if up.any() else None}))


if __name__ == '__main__':
    main()
