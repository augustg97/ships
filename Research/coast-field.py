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


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('patch'); ap.add_argument('coast'); ap.add_argument('out')
    for k in ('lon0', 'lat0', 'lon1', 'lat1'): ap.add_argument('--' + k, type=float, required=True)
    a = ap.parse_args()
    px = np.asarray(Image.open(a.patch).convert('RGB')).astype(np.int64)
    e = (px[..., 0] * 256 + px[..., 1]) / 65535 * 20000 - 11000
    src = gzip.open(a.coast, 'rt') if a.coast.endswith('.gz') else open(a.coast)
    ways = [el['geometry'] for el in json.load(src)['elements'] if el.get('type') == 'way' and el.get('geometry')]
    f, (mx, my), nseg = field(e, ways, a.lon0, a.lat0, a.lon1, a.lat1)
    b = np.clip(np.round(128 + f), 1, 255).astype(np.uint8)
    assert ((b > 128) == (e > 0)).all(), 'a cell changed sides'
    Image.fromarray(b, 'L').save(a.out, optimize=True)
    near = (np.abs(f) < D)
    print(f'{a.out}: {e.shape[1]}x{e.shape[0]} cells of {mx:.1f} x {my:.1f} m, {nseg} segments, '
          f'{int(near.sum())} cells within {D:.0f} m of the line')


if __name__ == '__main__':
    main()
