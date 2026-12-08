#!/usr/bin/env python3
"""r456: THE WATERLINE, TO OSM'S LINE INSIDE A CELL. Writes <patch>-coast.png beside a cut shore patch.

The Action decided land from water by the sign of the patch's height, read bilinearly. Every cell of a cut patch is land or water
(osm-coast-cut.py), so that sign changes only between the centres of a land cell and a water cell, at a place set by the two
heights (h / (h + 8) of the way from the land cell), and a coast that runs at an angle to the grid was drawn as a staircase of
30 m cells (r455 wit/bhq-b5.png). OSM's coastline, which the cut already reads, is traced from imagery at a few metres.

This writes one byte per cell of the patch: 128 + the distance in metres from the cell's centre to OSM's coastline, clamped to
127, POSITIVE where the cut raster has land and NEGATIVE where it has water. The sign at every cell centre is the raster's, so no
cell changes between land and water and nothing the CPU reads (the grounding grid, the placement, the audit's probes) moves.
Read bilinearly, the field's zero lies between a land centre and a water centre where OSM's line crosses between them, to the
metre. Where OSM's line is more than 127 m from both centres (a coast the raster has and OSM does not, such as a dug harbour kept
as land), the zero falls half way, on the cell edge.

  python3 Research/coast-field.py PATCH.png COAST.json.gz OUT.png --lon0 .. --lat0 .. --lon1 .. --lat1 ..

r458: --beach BEACH.json.gz (Research/osm-coast/fetch_beach.py: natural=beach and natural=shingle areas) adds a second byte, G:
128 + the signed distance in metres from the cell's centre to the edge of the nearest mapped beach or shingle area, POSITIVE
inside one, clamped to 127. The shader (BT_LAND_FRAG) lays sand where it is above zero, so each beach has its mapped extent:
Chesil's ridge, Pevensey's shingle, and nothing on Portland's limestone, where one drawn width per coast laid a rim round all of
it. Ways are closed rings; a multipolygon relation's member ways are joined end to end into rings, inner rings cut out.
Unclosed ways and nodes carry no extent and are counted and left out.

--cliff CLIFF.json.gz (Research/osm-coast/fetch_cliff.py: natural=cliff, mapped at the cliff's top edge) adds a third byte, B:
the distance in metres from the cell's centre to the nearest mapped cliff line, clamped to 127. The shader draws low ground
between a mapped cliff and the waterline as the face's rock (fallen chalk, a wave-cut platform) where OSM maps no beach, since
under most of Beachy Head and the Seven Sisters it maps none and that ground was drawn as grass.

The shader (BTSHORE btLandAt) uses it in place of the height's sign inside the fine patch, except on the intertidal ground,
where the day's tide decides, and in the 1.5 km where the fine patch hands over to the wide one.
"""
import argparse, gzip, json, math
import numpy as np
from PIL import Image

D = 127.0


def field(e, ways, lon0, lat0, lon1, lat1):
    H, W = e.shape
    cl = math.cos(math.radians(0.5 * (lat0 + lat1)))
    mx = (lon1 - lon0) / W * 111195.0 * cl          # metres per cell, east
    my = (lat1 - lat0) / H * 111195.0               # metres per cell, south
    def M(lon, lat): return ((lon - lon0) / (lon1 - lon0) * W * mx, (lat1 - lat) / (lat1 - lat0) * H * my)
    dist = np.full((H, W), D, np.float64)
    nseg = 0
    for g in ways:
        pts = [M(p['lon'], p['lat']) for p in g]
        for (x0, y0), (x1, y1) in zip(pts[:-1], pts[1:]):
            i0 = max(0, int(math.floor(min(x0, x1) - D) / mx)); i1 = min(W - 1, int(math.ceil((max(x0, x1) + D) / mx)))
            j0 = max(0, int(math.floor(min(y0, y1) - D) / my)); j1 = min(H - 1, int(math.ceil((max(y0, y1) + D) / my)))
            if i1 < i0 or j1 < j0: continue
            nseg += 1
            cx = (np.arange(i0, i1 + 1) + 0.5) * mx; cy = (np.arange(j0, j1 + 1) + 0.5) * my
            X, Y = np.meshgrid(cx, cy)
            dx, dy = x1 - x0, y1 - y0; L2 = dx * dx + dy * dy
            t = np.clip(((X - x0) * dx + (Y - y0) * dy) / L2, 0, 1) if L2 > 0 else 0.0
            d = np.hypot(X - (x0 + t * dx), Y - (y0 + t * dy))
            sub = dist[j0:j1 + 1, i0:i1 + 1]
            np.minimum(sub, d, out=sub)
    land = e > 0
    f = np.where(land, np.maximum(dist, 1.0), -np.maximum(dist, 1.0))
    return f, (mx, my), nseg


def rings_of(els):
    """closed rings per area: [(outer rings, inner rings)], plus a count of what has no extent"""
    areas, skipped = [], 0
    def key(p): return (round(p['lon'], 7), round(p['lat'], 7))
    def join(parts):
        parts = [list(g) for g in parts if len(g) > 1]; out = []
        while parts:
            r = parts.pop(0)
            while key(r[0]) != key(r[-1]):
                for i, g in enumerate(parts):
                    if key(g[0]) == key(r[-1]): r += g[1:]; break
                    if key(g[-1]) == key(r[-1]): r += g[::-1][1:]; break
                else: break
                parts.pop(i)
            if key(r[0]) == key(r[-1]) and len(r) > 3: out.append(r)
        return out
    for el in els:
        if el.get('type') == 'way' and el.get('geometry'):
            g = el['geometry']
            if len(g) > 3 and key(g[0]) == key(g[-1]): areas.append(([g], []))
            else: skipped += 1
        elif el.get('type') == 'relation':
            ms = [m for m in el.get('members', []) if m.get('type') == 'way' and m.get('geometry')]
            o = join([m['geometry'] for m in ms if m.get('role', 'outer') in ('outer', '')])
            i = join([m['geometry'] for m in ms if m.get('role') == 'inner'])
            if o: areas.append((o, i))
            else: skipped += 1
        else: skipped += 1
    return areas, skipped


def beach_field(shape, areas, lon0, lat0, lon1, lat1):
    """signed distance (m) from each cell centre to the nearest mapped beach's edge, positive inside one"""
    from PIL import ImageDraw
    H, W = shape
    cl = math.cos(math.radians(0.5 * (lat0 + lat1)))
    mx = (lon1 - lon0) / W * 111195.0 * cl; my = (lat1 - lat0) / H * 111195.0
    SS = 4                                             # inside test at 4x, read at each cell's centre
    inside = np.zeros((H, W), bool)
    ways = []
    for outer, inner in areas:
        im = Image.new('1', (W * SS, H * SS), 0); dr = ImageDraw.Draw(im)
        for ring, v in [(r, 1) for r in outer] + [(r, 0) for r in inner]:
            dr.polygon([((p['lon'] - lon0) / (lon1 - lon0) * W * SS, (lat1 - p['lat']) / (lat1 - lat0) * H * SS) for p in ring], fill=v)
            ways.append(ring)
        a = np.asarray(im, dtype=bool)[SS // 2::SS, SS // 2::SS]
        inside |= a
    d, _, _ = field(np.ones(shape), ways, lon0, lat0, lon1, lat1)   # unsigned distance to every ring's edge (all 'land')
    return np.where(inside, d, -d)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('patch'); ap.add_argument('coast'); ap.add_argument('out')
    for k in ('lon0', 'lat0', 'lon1', 'lat1'): ap.add_argument('--' + k, type=float, required=True)
    ap.add_argument('--beach', help='r458: OSM beach/shingle areas; writes the G byte')
    ap.add_argument('--cliff', help='r458: OSM cliff lines; writes the B byte (needs --beach)')
    ap.add_argument('--flats-field', help="r480: writes a second PNG beside OUT for a patch with intertidal ground (B > 0): R is 128 + "
                    "the distance to OSM's coastline signed POSITIVE on the flat, G is 255 where that line is within 45 m of the cell's centre")
    ap.add_argument('--bed', help="r481: a bathymetry GeoTIFF covering the patch's own bounds, pixel-is-area (EMODnet DTM, metres about "
                    "chart datum, depth negative); with --flats-field it writes the B byte: the bed under the patch's floor water, 8 per metre below mean level")
    ap.add_argument('--zh', help="r481: chart datum about mean level, as lon:NM,... (SHOM RAM's niveau moyen above zero hydrographique)")
    ap.add_argument('--tide', help="r481: the --tide table osm-coast-cut.py drew the flat with (lon:MHWS:MLWS,...); the bed is held at or below MLWS")
    ap.add_argument('--marsh', help="r469: OSM saltmarsh areas (fetch_marsh.py). marsh-raise.py lifts the marsh OSM maps seaward of its "
                    "coastline out of the sea, and there the waterline is the marsh's edge, not OSM's coastline behind it")
    a = ap.parse_args()
    px = np.asarray(Image.open(a.patch).convert('RGB')).astype(np.int64)
    e = (px[..., 0] * 256 + px[..., 1]) / 65535 * 20000 - 11000
    src = gzip.open(a.coast, 'rt') if a.coast.endswith('.gz') else open(a.coast)
    ways = [el['geometry'] for el in json.load(src)['elements'] if el.get('type') == 'way' and el.get('geometry')]
    if a.marsh:
        # r469: every edge of a mapped saltmarsh that runs beside drawn water is a waterline: the seaward edge of a marsh
        # marsh-raise.py lifted, and the banks of the creeks inside it. An edge is kept, segment by segment, where a water cell
        # lies within one cell of its midpoint; a marsh edge inland, away from the water, is not a coast.
        msrc = gzip.open(a.marsh, 'rt') if a.marsh.endswith('.gz') else open(a.marsh)
        mareas, _ = rings_of(json.load(msrc)['elements'])
        H, W = e.shape; wp = np.pad(e <= 0, 1)
        nearw = np.zeros((H, W), bool)
        for dy in (0, 1, 2):
            for dx in (0, 1, 2): nearw |= wp[dy:dy + H, dx:dx + W]
        nm = 0
        for outer, inner in mareas:
            for r in outer + inner:
                for q0, q1 in zip(r[:-1], r[1:]):
                    # a long straight edge is cut into pieces of at most a quarter cell first: tested whole, at its midpoint, a
                    # 500 m edge along open water was dropped wherever its middle lay more than a cell from the water (r469
                    # wit/kalamas: a stepped seaward edge)
                    n = max(1, int(math.ceil(max(abs(q1['lon'] - q0['lon']) / (a.lon1 - a.lon0) * W,
                                                 abs(q1['lat'] - q0['lat']) / (a.lat1 - a.lat0) * H) * 4)))
                    for k in range(n):
                        p0 = {'lon': q0['lon'] + (q1['lon'] - q0['lon']) * k / n, 'lat': q0['lat'] + (q1['lat'] - q0['lat']) * k / n}
                        p1 = {'lon': q0['lon'] + (q1['lon'] - q0['lon']) * (k + 1) / n, 'lat': q0['lat'] + (q1['lat'] - q0['lat']) * (k + 1) / n}
                        i = int(((p0['lon'] + p1['lon']) / 2 - a.lon0) / (a.lon1 - a.lon0) * W)
                        j = int((a.lat1 - (p0['lat'] + p1['lat']) / 2) / (a.lat1 - a.lat0) * H)
                        if 0 <= i < W and 0 <= j < H and nearw[j, i]: ways.append([p0, p1]); nm += 1
        print(f'  marsh edges beside drawn water: {nm} segments of {len(mareas)} areas')
    f, (mx, my), nseg = field(e, ways, a.lon0, a.lat0, a.lon1, a.lat1)
    b = np.clip(np.round(128 + f), 1, 255).astype(np.uint8)
    assert ((b > 128) == (e > 0)).all(), 'a cell changed sides'
    if a.beach:
        bs = gzip.open(a.beach, 'rt') if a.beach.endswith('.gz') else open(a.beach)
        areas, skipped = rings_of(json.load(bs)['elements'])
        bf = beach_field(e.shape, areas, a.lon0, a.lat0, a.lon1, a.lat1)
        g = np.clip(np.round(128 + bf), 1, 255).astype(np.uint8)
        bb = np.full_like(b, 127)
        if a.cliff:
            cs = gzip.open(a.cliff, 'rt') if a.cliff.endswith('.gz') else open(a.cliff)
            cw = []
            for el in json.load(cs)['elements']:
                if el.get('type') == 'way' and el.get('geometry'): cw.append(el['geometry'])
                elif el.get('type') == 'relation': cw += [m['geometry'] for m in el.get('members', []) if m.get('geometry')]
            cd, _, _ = field(np.ones(e.shape), cw, a.lon0, a.lat0, a.lon1, a.lat1)
            bb = np.clip(np.round(cd), 0, 127).astype(np.uint8)
            print(f'  cliffs: {len(cw)} lines, {int((cd < 60).sum())} cells within 60 m of one')
        Image.fromarray(np.dstack([b, g, bb]), 'RGB').save(a.out, optimize=True)
        print(f'  beaches: {len(areas)} areas, {skipped} without extent left out, {int((bf > 0).sum())} cells inside, '
              f'{int(((bf > 0) & (e > 0)).sum())} of them land')
    else:
        Image.fromarray(b, 'L').save(a.out, optimize=True)
    if a.flats_field:
        # r480: THE FLAT'S LANDWARD EDGE IS OSM'S COASTLINE, INSIDE THE CELL. The patch's B byte marks the intertidal cells, and the
        # Action laid the flat's sand by that byte read bilinearly, so the sand met the grass in 30 m steps along the dune foot (r479
        # wit/wissant-ab.png). The flat is the ground OSM maps seaward of its coastline (osm-coast-cut.py --flats), so between a flat
        # cell and a land cell beside it OSM's line is the edge: it runs between the two centres on 84% of such pairs at Gravelines
        # (r480 edge.py). R is that line's distance signed by the flat, so its zero falls where the line crosses between them. G says
        # where the line is near enough to be the edge (45 m, a cell and a half); elsewhere (the flat's seaward edge, a pier or a
        # groyne the raster draws as land) the edge is the cell mask's, and the shader keeps the bilinear B there.
        fb = px[..., 2] > 0
        dd = np.abs(f)
        fr = np.clip(np.round(128 + np.where(fb, dd, -dd)), 1, 255).astype(np.uint8)
        fg = np.where(dd < 45.0, 255, 0).astype(np.uint8)
        assert ((fr > 128) == fb).all(), 'a cell changed sides of the flat'
        fbb = np.zeros_like(fr)
        if a.bed:
            # r481: THE BED BEYOND THE FLAT. The cut floors every water cell at -8 m, and the sea shader read such a cell as BT_DEEP (60 m,
            # no bed). Where the flat meets that water the bed's depth jumped from a metre to 60 m across one cell, so the edge of the pale
            # water over the flat was drawn by the cells' mask, read bilinearly: a staircase of 30 m steps along the whole Gravelines coast
            # (r480 wit/oye-ab3.png). The seabed there does not drop 5 m at the flat's edge: off Oye EMODnet reads -1.0, -5.0, -7.9, -8.8,
            # -11.0 m below chart datum at 51.010-51.030 N, a shoreface falling about 1 in 140. B holds that bed under each floor cell:
            # EMODnet's DTM read bilinearly at the cell's centre, moved from chart datum to mean level by SHOM's niveau moyen (--zh,
            # interpolated in longitude as the tide is), and held at or below the flat's MLWS, so ground EMODnet calls drying that OSM
            # does not map as intertidal stays water at every tide. 0 = no bed record (land, flat, or water above the floor).
            from PIL import Image as _I
            bt = np.asarray(_I.open(a.bed), dtype=np.float64)
            BH, BW = bt.shape; H, W = e.shape
            bx = (np.arange(W) + 0.5) / W * BW - 0.5; by = (np.arange(H) + 0.5) / H * BH - 0.5
            X, Y = np.meshgrid(np.clip(bx, 0, BW - 1), np.clip(by, 0, BH - 1))
            x0 = np.minimum(np.floor(X).astype(int), BW - 2); y0 = np.minimum(np.floor(Y).astype(int), BH - 2)
            fx = X - x0; fy = Y - y0
            z = (bt[y0, x0] * (1 - fx) * (1 - fy) + bt[y0, x0 + 1] * fx * (1 - fy) + bt[y0 + 1, x0] * (1 - fx) * fy + bt[y0 + 1, x0 + 1] * fx * fy)
            lon = a.lon0 + (np.arange(W) + 0.5) / W * (a.lon1 - a.lon0)
            zt = sorted(tuple(map(float, t.split(':'))) for t in a.zh.split(','))
            nm = np.interp(lon, [t[0] for t in zt], [t[1] for t in zt])[None, :]
            st = sorted(tuple(map(float, t.split(':'))) for t in a.tide.split(','))
            lo = np.interp(lon, [t[0] for t in st], [t[2] for t in st])[None, :]
            hb = np.minimum(z - nm, lo)                       # metres about mean level
            floor = (e < -7.4) & ~fb & np.isfinite(hb)
            fbb = np.where(floor, np.clip(np.round(-hb * 8), 1, 255), 0).astype(np.uint8)
            print(f'  r481 bed: {int(floor.sum())} floor cells given EMODnet\'s bed, {int((floor & (-hb < 8)).sum())} of them shallower than the '
                  f'-8 m floor; {int((floor & (z - nm > lo)).sum())} held at MLWS; deepest {(-hb[floor]).max():.1f} m')
            a.bed_stats = dict(cells=int(floor.sum()), shallower=int((floor & (-hb < 8)).sum()), heldAtMLWS=int((floor & (z - nm > lo)).sum()))
        Image.fromarray(np.dstack([fr, fg, fbb]), 'RGB').save(a.flats_field, optimize=True)
        ed = fb & ~np.pad(fb, 1)[2:, 1:-1] | fb & ~np.pad(fb, 1)[:-2, 1:-1] | fb & ~np.pad(fb, 1)[1:-1, 2:] | fb & ~np.pad(fb, 1)[1:-1, :-2]
        print(f'  r480 flats field: {int(fb.sum())} flat cells, {int(ed.sum())} on its edge, {int((ed & (dd < 45)).sum())} of them within 45 m of the coastline')
    near = (np.abs(f) < D)
    print(f'{a.out}: {e.shape[1]}x{e.shape[0]} cells of {mx:.1f} x {my:.1f} m, {nseg} segments, '
          f'{int(near.sum())} cells within {D:.0f} m of the line')


if __name__ == '__main__':
    main()
