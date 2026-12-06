#!/usr/bin/env python3
"""r468: THE SALTMARSH OSM MAPS, AS A FIELD BESIDE A CUT SHORE PATCH. Writes <patch>-marsh.png, one byte a cell.

r467 took the beach off the banks of joined water (a lagoon, a creek) and left them the land's own cover, grass to the water.
Where the bank floods at spring tides it is saltmarsh: cordgrass, sea purslane and glasswort over mud cut by creeks, a different
ground from pasture. OpenStreetMap maps it as wetland=saltmarsh areas (Research/osm-coast/fetch_marsh.py).

The byte is 128 + the signed distance in metres from the cell's centre to the edge of the nearest mapped saltmarsh area, POSITIVE
inside one, clamped to 127: the same encoding as coast-field.py's beach byte (beach_field, which this reuses), so a strip
narrower than a 30 m cell still reads a few metres negative at the cells beside it. BT_LAND_FRAG draws marsh where it is above
zero, on land; a marsh OSM maps seaward of its coastline lies on cells the cut made water, and is counted and reported here.

  python3 Research/marsh-field.py PATCH.png MARSH.json.gz OUT.png --lon0 .. --lat0 .. --lon1 .. --lat1 ..
"""
import argparse, gzip, json, importlib.util, os
import numpy as np
from PIL import Image

spec = importlib.util.spec_from_file_location('coast_field', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'coast-field.py'))
cf = importlib.util.module_from_spec(spec); spec.loader.exec_module(cf)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('patch'); ap.add_argument('marsh'); ap.add_argument('out')
    for k in ('lon0', 'lat0', 'lon1', 'lat1'): ap.add_argument('--' + k, type=float, required=True)
    a = ap.parse_args()
    px = np.asarray(Image.open(a.patch).convert('RGB')).astype(np.int64)
    e = (px[..., 0] * 256 + px[..., 1]) / 65535 * 20000 - 11000
    ms = gzip.open(a.marsh, 'rt') if a.marsh.endswith('.gz') else open(a.marsh)
    areas, skipped = cf.rings_of(json.load(ms)['elements'])
    mf = cf.beach_field(e.shape, areas, a.lon0, a.lat0, a.lon1, a.lat1)
    m = np.clip(np.round(128 + mf), 1, 255).astype(np.uint8)
    Image.fromarray(m, 'L').save(a.out, optimize=True)
    ins = mf > 0
    out = {'areas': len(areas), 'skipped': skipped, 'cells': int(ins.sum()), 'land': int((ins & (e > 0)).sum()),
           'water': int((ins & (e <= 0)).sum())}
    print(a.out, json.dumps(out))


if __name__ == '__main__':
    main()
