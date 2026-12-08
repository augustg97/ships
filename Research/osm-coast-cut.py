#!/usr/bin/env python3
"""r410: cut a shore patch's land by OpenStreetMap's coastline, in one direction only.

The fine patches' land is SRTM's at about 90 m, resampled to 20-30 m, and every cell SRTM saw as partly land is land. Along
the Myeongnyang strait the drawn land reached 100-300 m past the real shore into the water, and Yangdo, an islet about 1 km
across beside the Korean line's station, was joined to the Haenam shore (r409 wit/myo-osm-coast.png). OSM's coastline is
traced from imagery at a few metres.

OSM's coastline is the MODERN coast, so it cannot be copied whole. It differs from the coast of 1588, 1571, 1597 or 480 BC
in one direction in every one of the four patches: the land has grown. Korea's south-west coast was diked and reclaimed in
the 20th century; the coast at Gravelines has built out since 1588; the Acheloos delta has advanced on the Echinades since
1571; the Piraeus shore carries moles and fill. None of the four has lost much land to the sea since the period. So:

  * where OSM has SEA and the raster has land, the land is the raster's mixed cells, and the cell becomes water (-8 m,
    the bake's floor). The sea of today was sea then.
  * where OSM has LAND and the raster has water, the cell stays water. That land may be newer than the period (a seawall,
    a polder, a harbour mole), and this tool does not decide.

⚠ OSM'S SEA ALSO HOLDS WATER DUG AFTER THE PERIOD. At Gravelines it runs 1.5 km inland up Dunkirk's Port Ouest docks, the
canalised Aa and Calais harbour (r410 wit/gravelines-deep.png), all land or marsh in 1588, and the cut opened them as channels
in the Action. Distance from the raster's water does not tell them from a real smear: the smear in Wissant bay reaches 1.1 km,
the docks 1.5 km. r411: the dug water is excluded by OSM's own record of it (--dug, dug_mask below): its harbours, docks,
basins, canals, locks and harbour works, closed across 120 m to take in the water between quays. A cut that does not reach the
raster's own water is not made, since it would open a pond inland. Gravelines is cut with them: python3 Research/osm-coast-cut.py
web/data/terrain/gravelines.png OUT.png Research/osm-coast/coast-gravelines.json.gz --lon0 1.55 --lat0 50.85 --lon1 2.55
--lat1 51.15 --dug Research/osm-coast/dug-gravelines.json.gz, run on the r410 raster, gives the shipped one byte for byte.
⚠ --dug is for a coast whose harbours were dug out of land. At Salamis OSM tags Piraeus's natural bays as harbours, which were
water in 480 BC, and the mask would keep the raster's smear in them as land (r411 HANDOFF). The pond rule runs on every patch, so
r412 re-cut Salamis and Myeongnyang with it.
r412: a cut that runs to the patch's edge counts as reaching the sea, and --cliff (Research/osm-coast/cliff-<patch>.json.gz, from
fetch_cliff.py) keeps the grade off the ground within 120 m of a cliff OSM maps. The four shipped rasters are made from r410's
inputs (build/staging/r410/head/) by Research/osm-coast/recut.sh, byte for byte.

Sides: OSM draws every coastline way with the land on its LEFT. The line is drawn into the grid as a 4-connected barrier;
the cells between barriers are labelled by 4-connected flood; each segment casts a vote, land on its left and sea on its
right, into the component on each side; a component is sea when its sea votes win. A component with no votes is left as
the raster has it. Barrier cells take the side of most of their four neighbours.

  python3 Research/osm-coast-cut.py IN.png OUT.png COAST.json --lon0 .. --lat0 .. --lon1 .. --lat1 .. [--grade 90] [--mask OUT.npy]

COAST.json (or .json.gz) is Overpass's `way[natural=coastline](bbox); out geom;` over the patch. The four patches' extracts,
fetched 2026-12-01, are in Research/osm-coast/ (OpenStreetMap contributors, ODbL).
"""
import argparse, json, math
from collections import deque
import numpy as np
from PIL import Image


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('inp'); ap.add_argument('out'); ap.add_argument('coast')
    for k in ('lon0', 'lat0', 'lon1', 'lat1'): ap.add_argument('--' + k, type=float, required=True)
    ap.add_argument('--grade', type=float, default=90.0, help='grade the land within this many metres of a cut down to the shore; 0 = off')
    ap.add_argument('--mask', help='write the OSM sea mask (bool, row 0 = north) here')
    ap.add_argument('--dug', help="r411: Overpass extract of the patch's harbours, docks, canals, locks and piers (fetch_dug.py); "
                                  "OSM sea inside them is not cut, being water dug after the period")
    ap.add_argument('--cliff', help="r412: Overpass extract of the patch's natural=cliff (fetch_cliff.py); the grade is not applied "
                                    "within --cliff-reach metres of a mapped cliff")
    ap.add_argument('--cliff-reach', type=float, default=120.0)
    ap.add_argument('--bridge', type=int, default=6, help="r459: join a held-back cut to the water through at most this many of "
                                                         "the coastline's own cells; 0 = off (r412's rule)")
    ap.add_argument('--joined-depth', type=float, default=2.0, help="r462: the depth, metres below mean sea level, the cells --bridge "
                                                                     "joins are drawn at, in place of the bake's -8 m floor; 0 = the floor")
    ap.add_argument('--flats', help="r413: Overpass extract of the patch's intertidal ground (fetch_flats.py: natural=beach|sand|shoal, "
                                    "wetland=tidalflat); the water under those areas is drawn as a slope from high water to low water")
    ap.add_argument('--tide', help="r413: the tidal levels the slope runs between, as lon:MHWS:MLWS,... in metres about mean sea "
                                   "level, interpolated in longitude between the stations")
    a = ap.parse_args()
    px = np.asarray(Image.open(a.inp).convert('RGB')).astype(np.int64)
    H, W = px.shape[:2]
    e = (px[..., 0] * 256 + px[..., 1]) / 65535 * 20000 - 11000
    # r435: WATER AT SEA LEVEL IS A STRUCTURE THE DEM SAW, NOT A SHOAL. The bake floors every water cell to -8 m, so no cell of
    # its output can lie between -8 m and 0 m, but the encoding steps 0.305 m, and ground the DEM put between 0 and 0.076 m
    # rounds to -0.076 m: water by sign, missed by the floor. Mapped, those cells are straight lines and rectangles, many of them
    # along the grid's axes. One crosses the neck of Uldolmok where OSM maps the Jindo Bridge (1984); the rest are unidentified,
    # built work at sea level or edges of the DEM's own void-fill. None is a measured depth, and r434 stood a Korean ship off one
    # as if it were a mud flat.
    # They take the floor here, on every patch; --flats then draws the real intertidal ground where OSM maps it.
    sl = (e > -7.5) & (e <= 0)
    e[sl] = -8.0
    print(f'{a.inp}: water above the bake floor (between -7.5 and 0 m), floored to -8 m: {int(sl.sum())} cells')
    kx = W / (a.lon1 - a.lon0); ky = H / (a.lat1 - a.lat0)
    def P(lon, lat): return ((lon - a.lon0) * kx, (a.lat1 - lat) * ky)

    import gzip
    src = gzip.open(a.coast, 'rt') if a.coast.endswith('.gz') else open(a.coast)
    ways = [el['geometry'] for el in json.load(src)['elements'] if el.get('type') == 'way' and el.get('geometry')]
    bar = np.zeros((H, W), bool)
    votes = []   # (x, y, is_sea)
    cl = math.cos(math.radians(0.5 * (a.lat0 + a.lat1)))
    for g in ways:
        for p, q in zip(g[:-1], g[1:]):
            x0, y0 = P(p['lon'], p['lat']); x1, y1 = P(q['lon'], q['lat'])
            n = max(2, int(math.ceil(4 * max(abs(x1 - x0), abs(y1 - y0)))))
            pc = None
            for t in np.linspace(0, 1, n + 1):
                c = (int(math.floor(x0 + (x1 - x0) * t)), int(math.floor(y0 + (y1 - y0) * t)))
                if pc and c != pc and c[0] != pc[0] and c[1] != pc[1]:
                    for cx, cy in ((pc[0], c[1]), (c[0], pc[1])):   # close the diagonal so a 4-flood cannot pass
                        if 0 <= cx < W and 0 <= cy < H: bar[cy, cx] = True
                if 0 <= c[0] < W and 0 <= c[1] < H: bar[c[1], c[0]] = True
                pc = c
            # the land is on the way's left, in (east, north); one vote a side, 1.5 cells off the middle
            de, dn = (q['lon'] - p['lon']) * cl, q['lat'] - p['lat']
            L = math.hypot(de, dn)
            if L == 0: continue
            le, ln = -dn / L, de / L                     # left normal, east/north
            mx, my = P(0.5 * (p['lon'] + q['lon']), 0.5 * (p['lat'] + q['lat']))
            off = 1.5
            # pixel x runs east, pixel y runs south
            votes.append((mx + le * off, my - ln * off, False))
            votes.append((mx - le * off, my + ln * off, True))

    lab = np.full((H, W), -1, np.int32); lab[bar] = -2
    nlab = 0
    flat = lab.reshape(-1)
    for s in range(H * W):
        if flat[s] != -1: continue
        flat[s] = nlab; dq = deque([s])
        while dq:
            i = dq.popleft(); y, x = divmod(i, W)
            if x > 0 and flat[i - 1] == -1: flat[i - 1] = nlab; dq.append(i - 1)
            if x < W - 1 and flat[i + 1] == -1: flat[i + 1] = nlab; dq.append(i + 1)
            if y > 0 and flat[i - W] == -1: flat[i - W] = nlab; dq.append(i - W)
            if y < H - 1 and flat[i + W] == -1: flat[i + W] = nlab; dq.append(i + W)
        nlab += 1
    sea_v = np.zeros(nlab); land_v = np.zeros(nlab)
    for x, y, s in votes:
        xi, yi = int(math.floor(x)), int(math.floor(y))
        if 0 <= xi < W and 0 <= yi < H and lab[yi, xi] >= 0:
            (sea_v if s else land_v)[lab[yi, xi]] += 1
    voted = (sea_v + land_v) > 0
    comp_sea = sea_v > land_v
    sea = np.zeros((H, W), bool); known = np.zeros((H, W), bool)
    ok = lab >= 0
    sea[ok] = comp_sea[lab[ok]]; known[ok] = voted[lab[ok]]
    # barrier cells: the side of most of their four neighbours
    ys, xs = np.where(bar)
    for y, x in zip(ys, xs):
        s = k = 0
        for yy, xx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= yy < H and 0 <= xx < W and known[yy, xx] and not bar[yy, xx]: k += 1; s += sea[yy, xx]
        if k: known[y, x] = True; sea[y, x] = s * 2 > k
    # An island narrower than the votes' offset has no interior the flood can label, so the barrier cells took the sea's side
    # and r409's dune at the mouth of the Aa, a 4.6 ha ring of OSM coastline, was cut. Every closed ring that runs anticlockwise
    # (land on its left, inside) is filled as land outright.
    # r478: BY THE CELL CENTRES IT HOLDS (island_cells). Until r478 the ring went to PIL's polygon fill, outline included, which
    # rounds a vertex DOWN: a ring was filled up to a cell fat on its north and west sides, and a rock smaller than a cell could
    # land in the next cell. On Cephalonia's west coast an 8 x 10 m rock (way 544428081) stood in cell (621, 669) and filled
    # (620, 668) and (620, 669), and the cell it stands in stayed sea: the coast field then drew a 30-60 m blob a cell off the
    # rock, the "spikes" r477 saw on action-cephalonia-west. A ring that holds no cell centre (569 of Lepanto's 619 rings are
    # rocks under 1,800 m2) is given the cells its outline passes through, each the cell that holds the point.
    isl = np.zeros((H, W), bool); n_isl = 0; n_small = 0
    for g in ways:
        if len(g) < 4 or (g[0]['lon'], g[0]['lat']) != (g[-1]['lon'], g[-1]['lat']): continue
        A2 = sum((p['lon'] * q['lat'] - q['lon'] * p['lat']) for p, q in zip(g[:-1], g[1:]))
        if A2 <= 0: continue
        pts = [tuple(c - 0.5 for c in P(p['lon'], p['lat'])) for p in g]   # cell (y, x) is centred on (x, y)
        n_small += island_cells(pts, isl); n_isl += 1
    print(f'  {n_small} of the island rings hold no cell centre and take the cells their outline runs through')
    sea[isl] = False; known[isl] = True
    print(f'  {n_isl} closed island rings filled as land')
    mixed = int(((sea_v > 0) & (land_v > 0)).sum())
    tot = sea_v + land_v; close = np.where((tot > 0) & (np.minimum(sea_v, land_v) > 0.2 * tot))[0]
    if len(close):
        cnt = np.bincount(lab[ok], minlength=nlab)
        for c in close: print(f'  CLOSE VOTE: component {c}, {cnt[c]} cells, sea {int(sea_v[c])} land {int(land_v[c])}')
    cut = sea & known & (e > 0)
    n_dug = n_iso = 0
    dug = None
    if a.dug:
        dug = dug_mask(a.dug, W, H, P)
        n_dug = int((cut & dug).sum()); cut &= ~dug
        print(f'  OSM sea in a harbour, dock, canal, lock or pier ({int(dug.sum())} cells), not cut: {n_dug} cells')
    # A cut that does not reach the raster's own water would open a pond inland: the sea it belongs to is a dug channel whose
    # mouth was excluded above, or water behind a lock. Only cut cells 4-connected through cut cells to the raster's water, or to
    # the patch's edge, are cut.
    reach = (e <= 0) | cut
    rl = np.full((H, W), -1, np.int32); comp_wet = []
    rf = rl.reshape(-1); rr = reach.reshape(-1); ef = (e <= 0).reshape(-1); nr = 0
    for s0 in np.flatnonzero(rr):
        if rf[s0] != -1: continue
        rf[s0] = nr; dq = deque([s0]); wet = False
        while dq:
            i = dq.popleft(); wet |= bool(ef[i]); y, x = divmod(i, W)
            # r412: a cut that runs out of the patch runs into the sea beyond it. At Myeongnyang two inlets of 25 and 54 cells on
            # the west and south edges were held back as ponds because their sea lay outside the grid.
            wet |= x == 0 or x == W - 1 or y == 0 or y == H - 1
            for j, ok2 in ((i - 1, x > 0), (i + 1, x < W - 1), (i - W, y > 0), (i + W, y < H - 1)):
                if ok2 and rr[j] and rf[j] == -1: rf[j] = nr; dq.append(j)
        comp_wet.append(wet); nr += 1
    comp_wet = np.array(comp_wet, bool)
    iso = cut & ~comp_wet[np.maximum(rl, 0)]
    n_iso = int(iso.sum()); cut &= ~iso
    # r459: A CHANNEL NARROWER THAN TWO CELLS IS CLOSED BY ITS OWN COASTLINE. The line is drawn into the grid as a 4-connected
    # barrier, and barrier cells take the side of most of their neighbours, so where OSM's sea runs through a gap a cell or two
    # wide the banks' barriers meet across it and give it to the land. Behind Chesil Beach the Fleet lagoon, 13 km long and
    # mostly 65-900 m wide, joins Portland Harbour through Small Mouth, 60 m across, and narrows to two cells at the Narrows: both
    # closed, and 4,772 cells of the Fleet were held back above as a pond and drawn as land (r459 wit/fleet-mouth.png). The pond
    # rule is right for what it was written for, a dug channel whose mouth --dug excluded; a narrow natural channel is not that.
    # A held-back component is joined when it reaches the water through at most --bridge barrier cells (4-connected, a 0-1
    # search: a cut or water cell costs nothing, a barrier cell one). The barrier cells on that path are opened as water. Never
    # through --dug water, which stays excluded.
    n_br = n_brc = 0
    if a.bridge > 0 and n_iso:
        # The search starts from the water joined to the patch's edge, which is the sea the app's closeBasins keeps (a pocket of the
        # raster's own water inside the Fleet is "wet" to the rule above, but the app raises it to 0.3 m). It may step through the
        # coastline's cells and cells no vote reached (cost 1 each), never through --dug water or ground OSM calls land. A component
        # of OSM sea within --bridge such cells is joined, its held-back cells cut and the path's cells opened; then the search
        # runs again from the larger sea, so a lagoon behind two narrows is joined one narrows at a time.
        lab1 = np.where(rl >= 0, rl, nr).reshape(-1)
        border = np.zeros((H, W), bool); border[0, :] = border[-1, :] = border[:, 0] = border[:, -1] = True
        sea_comp = np.zeros(nr + 1, bool); sea_comp[np.unique(rl[border & (rl >= 0)])] = True; sea_comp[nr] = False
        osm_comp = np.zeros(nr + 1, bool); osm_comp[np.unique(rl[(rl >= 0) & sea & known])] = True; osm_comp[nr] = False
        okb = (bar | ~known) & ~reach
        if dug is not None: okb &= ~dug
        rrf = reach.reshape(-1); obf = okb.reshape(-1); isof = iso.reshape(-1)
        joined = np.zeros(H * W, bool); open_ = np.zeros(H * W, bool); INF = 1 << 30
        while True:
            seed = (sea_comp[lab1] & rrf) | open_
            dist = np.full(H * W, INF, np.int32); par = np.full(H * W, -1, np.int64); dq = deque()
            for i in np.flatnonzero(seed): dist[i] = 0; dq.append(i)
            while dq:
                i = dq.popleft(); d0 = dist[i]; y, x = divmod(int(i), W)
                for j, ok2 in ((i - 1, x > 0), (i + 1, x < W - 1), (i - W, y > 0), (i + W, y < H - 1)):
                    if not ok2: continue
                    if rrf[j] and not sea_comp[lab1[j]] and osm_comp[lab1[j]]: c = None   # a target: stop here
                    elif rrf[j]: c = 0
                    elif obf[j]: c = 1
                    else: continue
                    if c is None:
                        if d0 < dist[j]: dist[j] = d0; par[j] = i
                        continue
                    if d0 + c < dist[j] and d0 + c <= a.bridge:
                        dist[j] = d0 + c; par[j] = i
                        (dq.appendleft if c == 0 else dq.append)(j)
            tgt = rrf & ~sea_comp[lab1] & osm_comp[lab1] & (dist < INF)
            if not tgt.any(): break
            for comp in np.unique(lab1[tgt]):
                cells = np.flatnonzero(lab1 == comp); k = int(cells[np.argmin(dist[cells])])
                i = int(par[k])
                while i >= 0 and not seed[i]:
                    if obf[i]: open_[i] = True
                    i = int(par[i])
                joined[cells] = True; sea_comp[comp] = True
                print(f'  r459 joined: component {comp}, {len(cells)} cells, {int(isof[cells].sum())} of them held back, through {int(dist[k])} cells')
        joined = joined.reshape(H, W) & iso; open_ = open_.reshape(H, W)
        import os
        if os.environ.get('CUTDBG'): np.savez(os.environ['CUTDBG'], bar=bar, known=known, sea=sea, reach=reach, rl=rl, iso=iso, e=e)
        n_br = int(joined.sum()); n_brc = int(open_.sum())
        cut |= joined | open_; iso &= ~joined; n_iso -= n_br
    print(f'  cut cells that reach none of the raster\'s water, not cut: {n_iso} cells')
    print(f'  r459 held back but joined to the water through at most {a.bridge} coastline cells: {n_br} cells, {n_brc} coastline cells opened')
    newer = (~sea) & known & (e <= 0)
    mxm = (a.lon1 - a.lon0) * 111195 * math.cos(math.radians(0.5 * (a.lat0 + a.lat1))) / W
    mym = (a.lat1 - a.lat0) * 111195 / H
    ha = mxm * mym / 1e4
    print(f'{a.inp}: {len(ways)} coastline ways, {nlab} components ({int(voted.sum())} voted, {mixed} with votes both ways); '
          f'OSM sea {sea[known].mean() * 100:.1f}% of the voted cells; unvoted {int((~known).sum())} cells')
    print(f'  land the raster draws in OSM sea, cut to water: {int(cut.sum())} cells, {cut.sum() * ha:.0f} ha')
    print(f'  water the raster draws on OSM land, left as water: {int(newer.sum())} cells, {newer.sum() * ha:.0f} ha')
    out = e.copy(); out[cut] = -8.0
    # r462: WATER THE BRIDGE JOINS IS A LAGOON OR A CREEK, AND IT IS SHALLOW. The -8 m every other cut cell takes is the bake's floor,
    # which the Action reads as "deeper than the patch knows" (SEA_FRAG btBedDepth): it is not a depth. The water --bridge joins lies
    # behind a mouth one or two cells wide, and the patches' DEM and GEBCO's 15" cells (about 460 m) resolve none of it. The Fleet,
    # the largest (4,772 cells), is "no more than 2 metres" deep above the Narrows and up to 4-5 m in the lower Fleet
    # (chesilbeach.org/fleet, the Chesil and Fleet Nature Reserve's account). --joined-depth draws all of it at one stated depth,
    # 2 m by default: the upper Fleet's bound, a DEFAULT for every joined cell and not a survey of any of them.
    if a.joined_depth > 0 and n_br + n_brc:
        jd = joined | open_
        out[jd] = -a.joined_depth
        print(f'  r462 joined water drawn at {a.joined_depth:g} m, a stated default: {int(jd.sum())} cells')
    # The land behind a cut stood one source cell back from SRTM's coast, so its height is as mixed as the cut cells' were
    # (median 5.4 m one cell from the new shore at Myeongnyang, against 0.8 m on the raster's own coast). Within --grade metres
    # of a cut cell the ground is scaled down to 0.3 m at the shore: h' = 0.3 + (h - 0.3) * d / grade. Beyond it nothing moves.
    graded = np.zeros((H, W), bool)
    if a.grade > 0 and cut.any():
        R = int(math.ceil(a.grade / min(mxm, mym)))
        d = np.full((H, W), np.inf)
        cp = np.pad(cut, R)
        for dy in range(-R, R + 1):
            for dx in range(-R, R + 1):
                dd = math.hypot(dx * mxm, dy * mym)
                if dd > a.grade: continue
                sh = cp[R + dy:R + dy + H, R + dx:R + dx + W]
                d = np.where(sh & (d > dd), dd, d)
        graded = (out > 0.3) & (d < a.grade)
        if a.cliff:
            # r412: the grade draws a beach. Where OSM maps a cliff at the shore the ground behind the cut is the cliff, and the
            # grade laid it back: under Cap Blanc-Nez it took a 50 m cell 60 m from the shore down to 34 m. Neither the height
            # behind the shore nor the height of the smear in front of it tells a cliff from a beach: across the four patches
            # both are spread continuously with one peak (r412 scripts/cliffmeasure.py, smear.py), so the cliff is taken from
            # the record. Cells within --cliff-reach of a mapped cliff keep their height. OSM's cliff line is usually the top
            # edge, which stands back from the foot by the face's own width; the reach (one SRTM cell and a 20 m cell more) covers it.
            cm = cliff_mask(a.cliff, W, H, P)
            Rc = int(math.ceil(a.cliff_reach / min(mxm, mym))); near = np.zeros((H, W), bool); cpad = np.pad(cm, Rc)
            for dy in range(-Rc, Rc + 1):
                for dx in range(-Rc, Rc + 1):
                    if math.hypot(dx * mxm, dy * mym) <= a.cliff_reach: near |= cpad[Rc + dy:Rc + dy + H, Rc + dx:Rc + dx + W]
            print(f'  mapped cliff ({int(cm.sum())} cells): {int((graded & near).sum())} cells within {a.cliff_reach:.0f} m keep their height')
            graded &= ~near
        out[graded] = 0.3 + (out[graded] - 0.3) * d[graded] / a.grade
        print(f'  land within {a.grade:.0f} m of a cut graded to the shore: {int(graded.sum())} cells')
    ch = cut | graded | sl
    if a.flats:
        # r413: OSM's coastline is mean high water springs and the drawn sea stands at mean sea level, so the strip of beach
        # between them was drawn as sea: at Gravelines the cut put the shore at the dune foot, 3 m above the sea it meets
        # (r410 HANDOFF item 2). OSM maps the ground the tide uncovers seaward of the coastline as beach, sand, shoal or tidal
        # flat, out to about low water springs. Water cells under those areas are drawn as a plane from MHWS at the land to MLWS
        # at the area's seaward edge: h = MLWS + (MHWS - MLWS) * dO / (dL + dO), dL the distance to drawn land, dO the distance
        # to the area's edge. Cells above mean sea level are dry at mid-tide; the rest are shallows. Ground already land is not
        # touched. The levels are SHOM's (--tide); they are today's, and the profile between them is a plane, not a survey.
        assert a.tide, '--flats needs --tide'
        st = sorted(tuple(map(float, t.split(':'))) for t in a.tide.split(','))
        lon = a.lon0 + (np.arange(W) + 0.5) / kx
        hi = np.interp(lon, [t[0] for t in st], [t[1] for t in st])[None, :] * np.ones((H, 1))
        lo = np.interp(lon, [t[0] for t in st], [t[2] for t in st])[None, :] * np.ones((H, 1))
        fm = area_mask(a.flats, W, H, P)
        # Beaches between groynes are separate areas, and the cells between two of them drew as -8 m slots across the beach
        # (r413 wit/oye-zoom.png). A closing of 4 cells (120 m), the dug mask's, joins them; at 2 cells three slots stayed
        # (wit/oye-zoom2.png). The harbour mouths it could close across are dug water, which the raster keeps as land.
        for _ in range(4): fm = grow(fm)
        for _ in range(4): fm = grow(fm, inv=True)
        # r479: THE STRIP BETWEEN OSM'S COASTLINE AND THE FLAT'S TRACED EDGE IS THE FLAT. OSM's coastline is MHWS and the beach is
        # mapped seaward of it, but the two are traced separately and area_mask fills the beach's ring by PIL's polygon fill, so along a
        # beach that runs at an angle to the grid the mask's landward edge is a staircase. At each step one or two cut cells were left
        # between the land and the mask, at the cut's -8 m floor: 85 pockets, 194 cells on the Gravelines patch, drawn as a row of
        # deep blue pools along the dune foot of a beach dry at low water (r479 wit/wissant-r479.png). They also counted as open water
        # in dO below, so the flat beside each one dropped toward MLWS. A piece of OSM sea off the mask that touches it, does not reach
        # the patch's edge and lies against the land at every cell is that strip, and is taken into the flat. A channel across the
        # beach (the Aa at Grand-Fort-Philippe, 70 and 18 cells) has cells clear of the land and stays water.
        pk = strip_pockets((out <= 0) & sea & known & ~fm, fm, out > 0)
        print(f'  r479 water between the coastline and the flat taken into it: {int(pk.sum())} cells')
        fm |= pk
        fl = fm & sea & known & (out <= 0)   # seaward of the coastline only: a pond in the dunes is not intertidal
        # dO runs to the open water beyond the flat. To the area's edge it read the landward edge and the edges between
        # neighbouring areas as low water, and drew stripes of land across the flat at Oye (r413 wit/oye-zoom.png).
        # And it is open water on OSM's sea side: the ponds behind the dunes are water too, and as targets they held the slope
        # near 0 m right up to the dune foot at Oye (r413 wit/flats-zoom5.png).
        dL = chamfer(out > 0, mxm, mym); dO = chamfer((out <= 0) & ~fm & sea & known, mxm, mym)
        # A beach in front of land the raster leaves as water belongs to that land, which OSM has and the period did not:
        # Plage du Braek lies along the Port Ouest dike, which the raster draws as sea, and it stood 400 m out in open water
        # as a sandbar (r413 wit/flats-zoom3.png). A flat cell nearer to such land than to drawn land is left as the raster
        # has it. "Such land" is the raster's water on OSM land inside the harbour works (--dug): taken as all of the raster's
        # water on OSM land it also took in the ponds behind the Platier d'Oye and cut a wedge out of the flat (wit/flats-zoom4.png).
        made = newer & dug if dug is not None else np.zeros((H, W), bool)
        dN = chamfer(made, mxm, mym)
        ok = fl & np.isfinite(dL) & (dL <= dN)
        print(f'  intertidal cells nearer newer land than drawn land, left as water: {int((fl & (dL > dN)).sum())}')
        if a.mask: np.save(a.mask.replace('.npy', '-flats.npy'), np.stack([fm, fl, ok]))
        h = lo + (hi - lo) * dO / np.maximum(dL + dO, 1e-6)
        out[ok] = np.minimum(h[ok], hi[ok])
        ch = ch | ok
        print(f'  intertidal ground (OSM {int(fm.sum())} cells): {int(ok.sum())} water cells drawn as a slope from MHWS to MLWS, '
              f'{int((ok & (out > 0)).sum())} of them dry at mean sea level ({(ok & (out > 0)).sum() * ha:.0f} ha)')
    v = np.clip(np.round((out + 11000) / 20000 * 65535), 0, 65535).astype(np.int64)
    o = px.astype(np.uint8).copy()
    o[ch, 0] = (v[ch] >> 8); o[ch, 1] = (v[ch] & 255)
    if a.flats:
        # r413: B marks the intertidal cells (255). The Action takes the day's tide off the ground there and nowhere else
        # (BTSHORE.chunk.glsl, battle.js btShoreElev), so the tide moves the shore across the flats; a polder at 2 m behind
        # the dunes stays dry at high water, as its dike keeps it, and a cliff foot does not move.
        o[..., 2] = 0; o[ok, 2] = 255
    Image.fromarray(o).save(a.out, optimize=True)
    if a.mask: np.save(a.mask, np.stack([sea, known, cut, newer]))


def strip_pockets(wet, flat, land):
    """r479: the cells of each 4-connected piece of wet that touches flat, does not reach the grid's edge, and has land beside every
    one of its cells. A flood that meets a cell clear of the land, or the edge, or a cell an earlier flood refused, refuses its piece."""
    H, W = wet.shape
    def nb(m):
        o = np.zeros_like(m); o[1:] |= m[:-1]; o[:-1] |= m[1:]; o[:, 1:] |= m[:, :-1]; o[:, :-1] |= m[:, 1:]; return o
    byL = nb(land); byF = nb(flat)
    st = np.zeros((H, W), np.int8)   # 0 unseen, 1 taken, 2 refused
    res = np.zeros((H, W), bool)
    for y0, x0 in zip(*np.nonzero(wet & byL & byF)):
        if st[y0, x0]: continue
        comp = [(y0, x0)]; st[y0, x0] = 1; q = deque(comp); bad = False
        while q and not bad:
            y, x = q.popleft()
            if not byL[y, x] or y in (0, H - 1) or x in (0, W - 1): bad = True; break
            for yy, xx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if wet[yy, xx]:
                    if st[yy, xx] == 2: bad = True; break
                    if st[yy, xx] == 0: st[yy, xx] = 1; comp.append((yy, xx)); q.append((yy, xx))
        for c in comp: st[c] = 2 if bad else 1
        if not bad:
            for c in comp: res[c] = True
    return res


def island_cells(pts, out):
    """r478: mark in out[H, W] every cell whose centre (x, y) lies inside the closed ring pts (cell coordinates, x east, y south;
    cell (y, x) is centred on (x, y)), by even-odd crossings along each row of centres. A ring that holds no centre marks the
    cells its outline passes through, sampled every tenth of a cell, each point in the cell that holds it. Returns 1 for such a
    ring, else 0."""
    H, W = out.shape
    xy = np.array(pts, float)
    x0, y0, x1, y1 = xy[:-1, 0], xy[:-1, 1], xy[1:, 0], xy[1:, 1]
    ya = max(0, int(math.ceil(xy[:, 1].min()))); yb = min(H - 1, int(math.floor(xy[:, 1].max())))
    hit = False
    for yc in range(ya, yb + 1):
        m = (y0 <= yc) != (y1 <= yc)
        if not m.any(): continue
        xs = np.sort(x0[m] + (yc - y0[m]) * (x1[m] - x0[m]) / (y1[m] - y0[m]))
        for xa, xb in zip(xs[0::2], xs[1::2]):
            ca = max(0, int(math.ceil(xa))); cb = min(W - 1, int(math.floor(xb)))
            if cb >= ca:
                out[yc, ca:cb + 1] = True; hit = True
    if hit: return 0
    for (ax, ay), (bx, by) in zip(xy[:-1], xy[1:]):
        n = max(1, int(math.ceil(10 * max(abs(bx - ax), abs(by - ay)))))
        for t in np.linspace(0, 1, n + 1):
            cx = int(math.floor(ax + (bx - ax) * t + 0.5)); cy = int(math.floor(ay + (by - ay) * t + 0.5))
            if 0 <= cx < W and 0 <= cy < H: out[cy, cx] = True
    return 1


def cliff_mask(path, W, H, P):
    """r412: the cells under OSM's natural=cliff lines, and the outlines of cliff areas."""
    import gzip
    from PIL import ImageDraw
    src = gzip.open(path, 'rt') if path.endswith('.gz') else open(path)
    im = Image.new('L', (W, H), 0); dr = ImageDraw.Draw(im)
    for el in json.load(src)['elements']:
        gs = [el['geometry']] if el.get('geometry') else [m['geometry'] for m in el.get('members', []) if m.get('geometry')]
        for g in gs:
            pts = [tuple(c - 0.5 for c in P(p['lon'], p['lat'])) for p in g]
            if len(pts) >= 2: dr.line(pts, fill=1, width=1)
            elif pts: dr.point(pts, fill=1)
    return np.asarray(im).astype(bool)


def rings(members, role='outer'):
    """A multipolygon's rings of one role, joined from its member ways."""
    segs = [list(m['geometry']) for m in members if m.get('role', 'outer') == role and m.get('geometry')]
    out = []
    while segs:
        r = segs.pop(0)
        grown = True
        while grown and (r[0]['lon'], r[0]['lat']) != (r[-1]['lon'], r[-1]['lat']):
            grown = False
            for k, sg in enumerate(segs):
                a0, a1 = (sg[0]['lon'], sg[0]['lat']), (sg[-1]['lon'], sg[-1]['lat'])
                if a0 == (r[-1]['lon'], r[-1]['lat']): r += sg[1:]
                elif a1 == (r[-1]['lon'], r[-1]['lat']): r += sg[::-1][1:]
                else: continue
                segs.pop(k); grown = True; break
        out.append(r)
    return out


def area_mask(path, W, H, P):
    """r413: the cells inside a file's areas: closed ways, and multipolygons' outer rings less their inner rings. Lines and
    nodes carry no area and are skipped."""
    import gzip
    from PIL import ImageDraw
    src = gzip.open(path, 'rt') if path.endswith('.gz') else open(path)
    def pts(g): return [tuple(c - 0.5 for c in P(p['lon'], p['lat'])) for p in g]
    def closed(g): return len(g) >= 4 and (g[0]['lon'], g[0]['lat']) == (g[-1]['lon'], g[-1]['lat'])
    im = Image.new('L', (W, H), 0); dr = ImageDraw.Draw(im)
    holes = []
    for el in json.load(src)['elements']:
        if el['type'] == 'way' and el.get('geometry') and closed(el['geometry']): dr.polygon(pts(el['geometry']), fill=1, outline=1)
        elif el['type'] == 'relation' and el.get('members'):
            for r in rings(el['members']):
                if closed(r): dr.polygon(pts(r), fill=1, outline=1)
            holes += [r for r in rings(el['members'], 'inner') if closed(r)]
    for r in holes: dr.polygon(pts(r), fill=0, outline=0)
    return np.asarray(im).astype(bool)


def grow(x, inv=False):
    """One 4-neighbour dilation (or, with inv, erosion)."""
    x = ~x if inv else x
    d = x.copy(); d[1:] |= x[:-1]; d[:-1] |= x[1:]; d[:, 1:] |= x[:, :-1]; d[:, :-1] |= x[:, 1:]
    return ~d if inv else d


def chamfer(src, mx, my):
    """r413: distance in metres from every cell to the nearest True cell of src, by 8-neighbour relaxation (inf if none)."""
    H, W = src.shape
    d = np.where(src, 0.0, np.inf)
    steps = [(dy, dx, math.hypot(dx * mx, dy * my)) for dy in (-1, 0, 1) for dx in (-1, 0, 1) if dy or dx]
    while True:
        n = d.copy()
        for dy, dx, w in steps:
            sh = np.full((H, W), np.inf)
            sh[max(dy, 0):H + min(dy, 0), max(dx, 0):W + min(dx, 0)] = d[max(-dy, 0):H + min(-dy, 0), max(-dx, 0):W + min(-dx, 0)]
            np.minimum(n, sh + w, out=n)
        if np.array_equal(n, d): return d
        d = n


def dug_mask(path, W, H, P):
    """r411: the cells OSM draws as dug water or as a harbour work. Areas (closed ways, multipolygon outer rings) with
    water=harbour|dock|canal|lock|basin, waterway=dock|canal, harbour=*, landuse=harbour|port, industrial=port, and piers,
    breakwaters and quays, are filled. Groynes are not: they stand on open beaches, and at Sangatte, 120-200 m apart, the closing
    below filled the beach between them and kept the raster's smear there (r411 wit/sangatte.png). Piers stay in: Gravelines's
    jetties are what keep the Aa's channel, and without them 206 cells of it are cut. The cost is Sangatte's seawall, which OSM
    tags as a pier: a strip of smear 1-2 cells wide and 1.5 km long behind it is kept (r411 wit/sangatte2.png); the same features drawn as lines are drawn 3 cells wide. Then closed across
    4 cells and dilated by one."""
    import gzip
    from PIL import ImageDraw
    els = []
    for f in path.split(','):
        src = gzip.open(f, 'rt') if f.endswith('.gz') else open(f)
        els += json.load(src)['elements']
    def is_dug(t):
        return (t.get('water') in ('harbour', 'dock', 'canal', 'lock', 'basin') or t.get('waterway') in ('dock', 'canal', 'lock')
                or 'harbour' in t or t.get('landuse') in ('harbour', 'port') or t.get('industrial') == 'port'
                or t.get('man_made') in ('pier', 'breakwater', 'quay'))
    im = Image.new('L', (W, H), 0); dr = ImageDraw.Draw(im)
    def pts(g): return [tuple(c - 0.5 for c in P(p['lon'], p['lat'])) for p in g]
    for el in els:
        t = el.get('tags', {})
        if not is_dug(t): continue
        if el['type'] == 'way' and el.get('geometry'):
            g = el['geometry']
            if len(g) >= 4 and (g[0]['lon'], g[0]['lat']) == (g[-1]['lon'], g[-1]['lat']) and t.get('waterway') != 'canal':
                dr.polygon(pts(g), fill=1, outline=1)
            else:
                dr.line(pts(g), fill=1, width=3)
        elif el['type'] == 'relation' and el.get('members'):
            for r in rings(el['members']):
                if len(r) >= 4 and (r[0]['lon'], r[0]['lat']) == (r[-1]['lon'], r[-1]['lat']): dr.polygon(pts(r), fill=1, outline=1)
                else: dr.line(pts(r), fill=1, width=3)
    m = np.asarray(im).astype(bool)
    def grow(x, inv=False):
        x = ~x if inv else x
        d = x.copy(); d[1:] |= x[:-1]; d[:-1] |= x[1:]; d[:, 1:] |= x[:, :-1]; d[:, :-1] |= x[:, 1:]
        return ~d if inv else d
    # OSM draws a port's land as a polygon that follows the quays, and leaves the water between them out of it: Calais's
    # avant-port, 150 m wide, lies in a notch of the Port de Calais polygon and was cut (r411 wit/calais-dug.png). A closing of
    # 4 cells (about 120 m each side) takes in water that lies between harbour works.
    c = m
    for _ in range(4): c = grow(c)
    for _ in range(4): c = grow(c, inv=True)
    return grow(c | m)


if __name__ == '__main__':
    main()
