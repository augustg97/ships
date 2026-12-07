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
import argparse, gzip, heapq, json, importlib.util, math, os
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


AREA_WATER = {None, 'river', 'tidal', 'lagoon', 'canal', 'stream', 'oxbow', 'stream_pool'}


def mapped_water(shape, els, lon0, lat0, lon1, lat1):
    """r470: cells OSM maps as a water course or water area. A line (waterway=tidal_channel|river|stream|canal) marks every cell it
    passes through, 4-connected: a diagonal step also marks the cell beside it, so the course is one channel the page's flood can
    follow. An area (natural=water of a running or tidal kind, waterway=riverbank) marks the cells whose centre lies inside it.
    Ponds, reservoirs, basins and the like are left out: in a marsh they are pans, and they do not reach the sea."""
    H, W = shape
    m = np.zeros(shape, bool); nl = na = 0
    def C(p): return ((p['lon'] - lon0) / (lon1 - lon0) * W, (lat1 - p['lat']) / (lat1 - lat0) * H)
    areas = []
    for el in els:
        t = el.get('tags', {})
        if el.get('type') == 'way' and t.get('waterway') in ('tidal_channel', 'river', 'stream', 'canal') and el.get('geometry'):
            g = [C(p) for p in el['geometry']]; nl += 1
            for (x0, y0), (x1, y1) in zip(g[:-1], g[1:]):
                n = max(1, int(math.ceil(4 * max(abs(x1 - x0), abs(y1 - y0)))))
                pi = pj = None
                for k in range(n + 1):
                    x = x0 + (x1 - x0) * k / n; y = y0 + (y1 - y0) * k / n
                    i, j = int(math.floor(x)), int(math.floor(y))
                    if pi is not None and i != pi and j != pj and 0 <= pj < H and 0 <= i < W: m[pj, i] = True
                    if 0 <= j < H and 0 <= i < W: m[j, i] = True
                    pi, pj = i, j
        elif (t.get('natural') == 'water' and t.get('water') in AREA_WATER) or t.get('waterway') == 'riverbank':
            areas.append(el)
    if areas:
        rings, _ = cf.rings_of(areas); na = len(rings)
        m |= cf.beach_field(shape, rings, lon0, lat0, lon1, lat1) > 0
    return m, nl, na


def cell_m(shape, a):
    """the grid's cell size in metres (the shorter side), at the patch's middle latitude"""
    H, W = shape; la = math.radians((a.lat0 + a.lat1) / 2)
    return min((a.lon1 - a.lon0) / W * 111320 * math.cos(la), (a.lat1 - a.lat0) / H * 110574)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('patch'); ap.add_argument('marsh'); ap.add_argument('out')
    for k in ('lon0', 'lat0', 'lon1', 'lat1'): ap.add_argument('--' + k, type=float, required=True)
    ap.add_argument('--level', type=float, required=True, help='the marsh platform, metres above mean sea level (a stated default)')
    ap.add_argument('--channels', help='r470: OSM water courses and areas (osm-coast/fetch_channels.py); the marsh cells they cross stay water')
    ap.add_argument('--joined-depth', type=float, default=2.0, help="r472: the depth, metres below mean sea level, of the water left open "
                    "through the marsh and the water reached only through it (osm-coast-cut.py's --joined-depth, r462); 0 leaves it at the floor")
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
    # r470: a creek OSM maps through the marsh stays water, where it reaches the sea through the water that is left. Until r470 the
    # only channels kept were the shortest grid paths below, which at Keyhaven ran as straight lines a cell wide across the marsh.
    # A mapped course that reaches the sea only through raised marsh is not kept (the path search below then finds the sea along it
    # if it is the nearest way), and neither is a mapped pond or pan.
    kept = 0; nl = na = 0; mw = np.zeros(e.shape, bool)
    if a.channels:
        cs = gzip.open(a.channels, 'rt') if a.channels.endswith('.gz') else open(a.channels)
        mw, nl, na = mapped_water(e.shape, json.load(cs)['elements'], a.lon0, a.lat0, a.lon1, a.lat1)
        cand = up & mw
        keep = cand & sea_of(((e <= 0) & ~up) | cand)
        kept = int(keep.sum()); up &= ~keep
        if os.environ.get('MR_DEBUG'): np.save(os.environ['MR_DEBUG'] + '-mw.npy', mw)
        print(f'  mapped water: {nl} courses, {na} areas; {int(cand.sum())} marsh cells on them, {kept} kept open (they reach the sea)')
    wet = (e <= 0) & ~up
    sea1 = sea_of(wet)
    shut = wet & ~sea1 & ~closed0
    reopened = 0; gaps = gapc = 0
    if shut.any() and a.channels:
        # r470: a shut body that OSM maps no water on, and whose every cell centre lies within one cell (30 m) of a mapped marsh,
        # is a gap between marsh polygons or a hole in one, narrower than the grid can draw as water: 86 of the Wight patch's 122
        # shut bodies were single cells 1-27 m outside a marsh edge. Until r470 each got a straight channel a cell wide to the sea.
        # It is raised with the marsh. A larger body (the upper channels of Langstone Harbour) keeps its channel below.
        comp0 = label4(shut); nb = int(comp0.max())
        far = shut & (mf < -cell_m(e.shape, a))
        bad = np.zeros(nb + 1, bool)
        np.logical_or.at(bad, comp0[far], True); np.logical_or.at(bad, comp0[shut & mw], True)
        gap = shut & ~bad[comp0]
        gaps = int(len(np.unique(comp0[gap]))); gapc = int(gap.sum())
        up |= gap; shut &= ~gap
        print(f'  {gaps} shut bodies are gaps in the mapped marsh ({gapc} cells), raised with it')
    if shut.any():
        # breadth-first from the open sea through raised cells and shut water (a body may reach the sea only through another);
        # each body's channel runs back from its own cell nearest the sea, and only raised cells on it are reopened
        # r470: the search is weighted. A raised cell OSM maps water on costs 1, any other raised cell 3, and shut water nothing,
        # so a channel follows a mapped creek wherever one runs toward the sea, and crosses unmapped marsh only where none does.
        dist = np.full(H * W, -1, np.int64); par = np.full(H * W, -1, np.int64); hq = []
        pas = (up | shut).ravel(); s1 = sea1.ravel()
        cost = np.where(shut.ravel(), 0, np.where(mw.ravel(), 1, 3)).astype(np.int64)
        best_d = {}
        for i in np.flatnonzero(s1):
            y, x = divmod(int(i), W)
            for j in ((i - W) if y > 0 else -1, (i + W) if y < H - 1 else -1, (i - 1) if x > 0 else -1, (i + 1) if x < W - 1 else -1):
                if j >= 0 and pas[j]:
                    d = int(cost[j]) + 1
                    if d < best_d.get(j, 1 << 60): best_d[j] = d; par[j] = -1; heapq.heappush(hq, (d, j))
        while hq:
            d, i = heapq.heappop(hq)
            if dist[i] >= 0: continue
            dist[i] = d; y, x = divmod(i, W)
            for j in ((i - W) if y > 0 else -1, (i + W) if y < H - 1 else -1, (i - 1) if x > 0 else -1, (i + 1) if x < W - 1 else -1):
                if j >= 0 and pas[j] and dist[j] < 0:
                    dj = d + int(cost[j])
                    if dj < best_d.get(j, 1 << 60): best_d[j] = dj; par[j] = i; heapq.heappush(hq, (dj, j))
        comp = label4(shut)
        if os.environ.get('MR_DEBUG'): np.save(os.environ['MR_DEBUG'] + '-shut.npy', comp)
        cf_ = comp.ravel(); best = {}
        for i in np.flatnonzero(shut.ravel()):
            c = cf_[i]
            if dist[i] >= 0 and (c not in best or dist[i] < dist[best[c]]): best[c] = int(i)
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
    # r472: THE WATER LEFT OPEN THROUGH THE MARSH IS JOINED WATER. The channels kept above (a mapped creek, or the weighted path) were
    # left at the cut's -8 m floor with no tide mark, which is how the page knows the open sea (BTSHORE btJoinedCell: above -7.4 m
    # with the B byte clear is joined; SEA_FRAG btCellBed floors joined water in mud and the swell does not reach it). So the Action
    # drew the Keyhaven creek, a channel a cell wide between marsh banks, as open sea with the sea's swell and bed. A creek through a
    # marsh is still water behind the marsh, as the lagoons the cut's bridge joined (r459) are: no wave from the open sea reaches it.
    # Every water cell inside a mapped marsh, and every water cell that reaches the patch's edge only through one, is written at
    # --joined-depth (r462's stated default, 2 m) with the B byte clear. Water closed off before the raise is left (the page raises it).
    jn = jb = 0; jbod = []
    if a.joined_depth > 0:
        wl = (e <= 0) & ~up
        chan = wl & (mf > 0)
        joined = wl & ~sea_of(wl & ~chan) & ~closed0
        jb = int((joined & (px[..., 2] >= 128)).sum())
        vj = int(np.clip(np.round((-a.joined_depth + 11000) / 20000 * 65535), 0, 65535))
        o[joined, 0] = vj >> 8; o[joined, 1] = vj & 255; o[joined, 2] = 0
        jn = int(joined.sum())
        lj = label4(joined & ~chan)
        jbod = sorted(np.bincount(lj.ravel())[1:].tolist(), reverse=True)[:8] if lj.max() else []
        if os.environ.get('MR_DEBUG'): np.save(os.environ['MR_DEBUG'] + '-joined.npy', joined)
        print(f'  r472 joined: {int(chan.sum())} water cells inside the marsh, {jn - int(chan.sum())} more reached only through them '
              f'(largest bodies {jbod}); {jn} cells drawn at {a.joined_depth:g} m, {jb} had the B byte set')
    Image.fromarray(o).save(a.out, optimize=True)
    hv = (v / 65535 * 20000 - 11000)
    print(a.out, json.dumps({'areas': len(areas), 'skipped': skipped, 'raised': int(up.sum()), 'kept': kept, 'gaps': gaps, 'gapCells': gapc, 'reopened': reopened, 'joined': jn, 'level': round(hv, 3),
                             'from': {'min': round(float(e[up].min()), 2), 'max': round(float(e[up].max()), 2)} if up.any() else None}))


if __name__ == '__main__':
    main()
