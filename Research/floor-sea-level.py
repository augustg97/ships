#!/usr/bin/env python3
"""r435: floor a shore raster's water that stands above the bake's -8 m floor and is not marked intertidal.

The bake (bake-shore.py) floors every water cell to -8 m, because Terrain Tiles have no nearshore bathymetry. Until r435 it
tested the DEM's own height, E <= 0, and the 16-bit encoding steps 0.305 m: ground between 0 and 0.0763 m rounds to -0.076 m
and shipped as water 8 cm deep. Mapped, those cells are straight lines and rectangles, many along the grid's axes: one crosses
the neck of Uldolmok where OSM maps the Jindo Bridge, and the rest are unidentified (built work at sea level, or edges of the
DEM's void-fill). None is a measured depth.
bake-shore.py now tests the encoded value, and osm-coast-cut.py floors the fine patches; this does the same to a raster
already baked (the wide patches, which recut.sh does not touch). Cells the B channel marks intertidal (r413) are left alone.

  python3 Research/floor-sea-level.py IN.png OUT.png
"""
import sys
import numpy as np
from PIL import Image

px = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.int64)
e = (px[..., 0] * 256 + px[..., 1]) / 65535 * 20000 - 11000
sl = (e > -7.5) & (e <= 0) & (px[..., 2] == 0)
v = int(round((-8.0 + 11000) / 20000 * 65535))
o = px.astype(np.uint8).copy()
o[sl, 0] = v >> 8; o[sl, 1] = v & 255
Image.fromarray(o).save(sys.argv[2], optimize=True)
print(f'{sys.argv[1]}: {int(sl.sum())} cells of water above the floor, floored to -8 m')
