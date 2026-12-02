#!/usr/bin/env python3
"""r408: smooth a shore patch's coastline at its SOURCE's cell size.

The terrarium tiles under a shore patch mix sources. Along the Calais–Dunkirk coast the seaward edge of the dune line
comes from a coarse source and steps about 200 m at a time; the bake resampled those cells onto its 30 m grid, so the
coast was a staircase of 200 m blocks in the Action (r407 wit/hi-ba.jpg). The coast is only known to the source's cell,
and the cell's corners are not the coast.

The treatment: blur the land indicator (elev > 0) with a Gaussian of SIGMA metres (90 m, one cell of the ~3 arc-second land source) and threshold it at one half. A
straight coast stays where it is; a step's corners are rounded off. Cells that change from water to land take the
blurred height of the land round them (at least 0.3 m); cells that change from land to water take the bake's floor
(-8 m). Land that stays land keeps its height. Channels wider than about 4 sigma (300 m) keep their width.

r409: THE SMOOTHING RESHAPES A COAST; IT DOES NOT DECIDE WHETHER LAND EXISTS. At 90 m it erased every island narrower than
about 120 m, and with them some that stand well clear of the sea: a dune 13.7 m high at the mouth of the Aa off Gravelines,
an islet 7 m high off the Acheloos. Height is the test the data can answer. The strips it should remove (sea walls and
fish-pond dikes at Myeongnyang, 0.2 m; the flats of the Acheloos delta, 0.5-2.4 m; a mole off Piraeus, 3.9 m) all stand
under RELIEF_M. An island of the source whose top stands at RELIEF_M or more, and which the smoothing would cut by more than
half, keeps its own cells. Its coast keeps the source's steps, which on an island a few hundred metres across is one or two.

  python3 Research/smooth-coast.py IN.png OUT.png --lon0 .. --lat0 .. --lon1 .. --lat1 .. [--sigma 90] [--relief 5]
"""
import argparse, math
from collections import deque
import numpy as np
from PIL import Image

def blur(a, sx, sy):
    def k(s):
        r = max(1, int(math.ceil(3 * s)))
        x = np.arange(-r, r + 1); g = np.exp(-0.5 * (x / max(s, 1e-6)) ** 2); return g / g.sum(), r
    gx, rx = k(sx); gy, ry = k(sy)
    p = np.pad(a, ((0, 0), (rx, rx)), mode='edge')
    a = sum(gx[i] * p[:, i:i + a.shape[1]] for i in range(len(gx)))
    p = np.pad(a, ((ry, ry), (0, 0)), mode='edge')
    return sum(gy[i] * p[i:i + a.shape[0], :] for i in range(len(gy)))

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('inp'); ap.add_argument('out')
    for k in ('lon0', 'lat0', 'lon1', 'lat1'): ap.add_argument('--' + k, type=float, required=True)
    ap.add_argument('--sigma', type=float, default=90.0)
    ap.add_argument('--relief', type=float, default=5.0, help='r409: an island whose top stands this high is kept (m)')
    a = ap.parse_args()
    px = np.asarray(Image.open(a.inp).convert('RGB')).astype(np.int64)
    H, W = px.shape[:2]
    e = (px[..., 0] * 256 + px[..., 1]) / 65535 * 20000 - 11000
    lat = 0.5 * (a.lat0 + a.lat1)
    mx = (a.lon1 - a.lon0) * 111195 * math.cos(math.radians(lat)) / W
    my = (a.lat1 - a.lat0) * 111195 / H
    land = (e > 0).astype(float)
    s = blur(land, a.sigma / mx, a.sigma / my)
    new = s > 0.5
    hl = blur(np.where(e > 0, e, 0.0), a.sigma / mx, a.sigma / my) / np.maximum(s, 1e-6)
    out = e.copy()
    gain = new & (e <= 0); loss = (~new) & (e > 0)
    # r409: islands of the source with relief keep their land (the docstring says why)
    land0 = e > 0; seen = np.zeros(e.shape, bool); kept = []
    for y0, x0 in zip(*np.where(loss)):
        if seen[y0, x0]: continue
        q = deque([(y0, x0)]); seen[y0, x0] = True; cells = []
        while q:
            y, x = q.popleft(); cells.append((y, x))
            for yy, xx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if 0 <= yy < H and 0 <= xx < W and land0[yy, xx] and not seen[yy, xx]: seen[yy, xx] = True; q.append((yy, xx))
        c = np.array(cells); ys, xs = c[:, 0], c[:, 1]
        if e[ys, xs].max() >= a.relief and loss[ys, xs].mean() > 0.5:
            loss[ys, xs] = False
            kept.append((len(cells) * mx * my / 1e4, e[ys, xs].max(), a.lon0 + (xs.mean() + .5) / W * (a.lon1 - a.lon0),
                         a.lat1 - (ys.mean() + .5) / H * (a.lat1 - a.lat0)))
    for k in sorted(kept, key=lambda r: -r[0]):
        print(f'  island kept: {k[0]:.1f} ha, top {k[1]:.1f} m, at {k[2]:.4f} {k[3]:.4f}')
    out[gain] = np.maximum(hl[gain], 0.3)
    out[loss] = -8.0
    def perim(m): return int((m[:, 1:] != m[:, :-1]).sum() + (m[1:, :] != m[:-1, :]).sum())
    print(f'{a.inp}: {W}x{H} cell {mx:.0f}x{my:.0f} m, sigma {a.sigma} m; land gained {gain.sum()}, lost {loss.sum()} cells; '
          f'coast edges {perim(e > 0)} -> {perim(out > 0)}')
    v = np.clip(np.round((out + 11000) / 20000 * 65535), 0, 65535).astype(np.int64)
    o = np.zeros((H, W, 3), np.uint8); o[..., 0] = v >> 8; o[..., 1] = v & 255; o[..., 2] = px[..., 2]
    # unchanged cells keep their exact bytes
    keep = ~(gain | loss)
    o[keep, 0] = px[keep, 0]; o[keep, 1] = px[keep, 1]
    Image.fromarray(o).save(a.out, optimize=True)

if __name__ == '__main__':
    main()
