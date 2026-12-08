#!/usr/bin/env python3
"""r454: draw a mapped sea cliff as a face, in a shore patch already cut by osm-coast-cut.py.

The fine patches' land is SRTM's, resampled to about 30 m, and SRTM smears a vertical face across several cells. Beachy Head
is a chalk face about 160 m high whose top edge stands within a few tens of metres of its foot. In the r453 raster it falls
132, 123, 93, 74, 53, 28 m and then the sea, over 180 m: a 40 degree slope, which the Action drew as a pale bank of grass and
chalk however close the camera came (r453 cap2/w-bh.png, r454 cap1/bh-new.png with the denser land mesh). The raster cannot
say where in that ramp the face stands. OpenStreetMap can: natural=cliff is traced from imagery at a few metres, and is drawn
with the TOP of the cliff on the LEFT of the way.

A cliff way is drawn as a face where three things hold at a cell's nearest point on it: the water lies within FOOT_R (120 m)
past the line, the ground TOP_R behind the line stands FACE_H (10 m) or more and at a grade of FACE_G (0.3) or more down to the
water (a 15 per cent shore slope under a mapped rock bank at Perama is not a smear, and raising it moved the drawn shore 10 m
out at the end of the Persian line), and no other mapped cliff line lies across the ray that reads the ground (a stepped cliff:
Branscombe's Hooken landslip, White Nothe, the Undercliff, where the first pass raised a terrace 100 m and lowered it to a
beach). Then:

  * top side, distance d < TOP_R:  h' = max(h, hT(d)),  hT(d) = h(TOP_R) + g * (TOP_R - d),  where h(TOP_R) is the raster
    TOP_R metres in from the line along its normal and g the ground's own fall toward the line between TOP_R + 90 m and TOP_R,
    held to 0 where the ground rises toward the line: the smear only ever lowers the ground, and extrapolating a rise built
    a lip 26 m over White Nothe's crest. Where the ground rises inland (Fairlight, where the cliff stands at the foot of a hill)
    it keeps its own grade, which lies under the smear's cells and leaves them as they are.
  * foot side, every land cell whose distances to the line and to the water sum to FOOT_R or less (and a cell):
    h' = min(h, FOOT_H). The foot keeps its height when it is already lower, and stays land.
  * past a way's two ends the change fades over END_R (60 m), and a 3x3 median over the changed cells takes out the single-cell
    spikes left where several lines interleave (Bat's Head). Every land cell stays at FOOT_H or above.

No cell changes between land and water (asserted), so the water a ship is tested against keeps its cells. The drawn shore can
still move by part of a cell, because the Action interpolates heights between a water cell and a land cell.

Only open ways are used. A closed natural=cliff way is the outline of a cliff AREA, whose left side is not its top.
Cliffs inland (quarries, scarps, river banks) are not touched: on a hillside a 120 m reach cannot tell a smeared face from
the hill's own slope, and they are not what a ship's company sees. The samples are read from the input raster. A second run
on the output is not a no-op: a sample can fall in another cliff's changed band. Run it once, on the cut raster
(Research/osm-coast/recut.sh does).

  python3 Research/cliff-steepen.py IN.png OUT.png CLIFF.json.gz --lon0 .. --lat0 .. --lon1 .. --lat1 ..
"""
import argparse, gzip, json, math
import numpy as np
from PIL import Image

TOP_R = 120.0     # the smear's reach on the top side: one SRTM cell (90 m) and one cell of the raster more, as --cliff-reach
FOOT_R = 120.0    # a cliff is a sea cliff when its foot side reaches water within this: farther out the foot is ground of its own
FOOT_H = 1.0      # the beach at the foot, metres: land, under every palette's shore band
FACE_H = 10.0     # metres: the least height of ground behind a line that is drawn as a face
FACE_G = 0.3      # and the least grade from it to the water: a 15 per cent shore slope under a rock bank is not a smear
END_R = 60.0      # past a way's end the change fades out over this many metres, so the end leaves no step


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('inp'); ap.add_argument('out'); ap.add_argument('cliff')
    for k in ('lon0', 'lat0', 'lon1', 'lat1'): ap.add_argument('--' + k, type=float, required=True)
    ap.add_argument('--mask', help='write the changed cells (int8: +1 raised, -1 lowered) here')
    ap.add_argument('--foreshore', action='store_true', help="r479: the patch's B byte marks its intertidal ground (osm-coast-cut.py "
                    "--flats, 255): it is the sea's at every high water, so it counts as the water at a cliff's foot, and its height "
                    "is the flat's slope, which the pass does not lower")
    a = ap.parse_args()
    src = Image.open(a.inp); mode = src.mode
    px = np.array(src.convert('RGBA')).astype(np.int64)
    e = (px[..., 0] * 256 + px[..., 1]) / 65535.0 * 20000.0 - 11000.0
    H, W = e.shape
    mxm = (a.lon1 - a.lon0) * 111195 * math.cos(math.radians(0.5 * (a.lat0 + a.lat1))) / W
    mym = (a.lat1 - a.lat0) * 111195 / H
    # metres east and north of the patch's NW corner; a cell's centre is (col + 0.5, row + 0.5)
    def EN(lon, lat): return ((lon - a.lon0) / (a.lon1 - a.lon0) * W * mxm, -(a.lat1 - lat) / (a.lat1 - a.lat0) * H * mym)

    def samp(Em, Nm):
        """bilinear read of the INPUT raster at metres (E, N); NaN off the patch"""
        c = Em / mxm - 0.5; r = -Nm / mym - 0.5
        ok = (c >= 0) & (c <= W - 1) & (r >= 0) & (r <= H - 1)
        c = np.clip(c, 0, W - 1.001); r = np.clip(r, 0, H - 1.001)
        c0 = np.floor(c).astype(int); r0 = np.floor(r).astype(int); fc = c - c0; fr = r - r0
        v = (e[r0, c0] * (1 - fc) * (1 - fr) + e[r0, c0 + 1] * fc * (1 - fr)
             + e[r0 + 1, c0] * (1 - fc) * fr + e[r0 + 1, c0 + 1] * fc * fr)
        return np.where(ok, v, np.nan)

    els = json.load(gzip.open(a.cliff, 'rt') if a.cliff.endswith('.gz') else open(a.cliff))['elements']
    ways = [el['geometry'] for el in els if el.get('geometry') and len(el['geometry']) >= 2]
    opn = [g for g in ways if (g[0]['lon'], g[0]['lat']) != (g[-1]['lon'], g[-1]['lat'])]
    best = np.full((H, W), np.inf); side = np.zeros((H, W), np.int8); wgt = np.zeros((H, W))
    QE = np.zeros((H, W)); QN = np.zeros((H, W)); nE = np.zeros((H, W)); nN = np.zeros((H, W))
    reach = max(TOP_R, FOOT_R)
    pad_c = int(math.ceil(reach / mxm)) + 1; pad_r = int(math.ceil(reach / mym)) + 1
    for g in opn:
        pts = [EN(p['lon'], p['lat']) for p in g]
        n = len(pts)
        for i in range(n - 1):
            (aE, aN), (bE, bN) = pts[i], pts[i + 1]
            dE, dN = bE - aE, bN - aN; L2 = dE * dE + dN * dN
            if L2 < 1e-6: continue
            L = math.sqrt(L2)
            c0 = max(0, int(min(aE, bE) / mxm) - pad_c); c1 = min(W, int(max(aE, bE) / mxm) + pad_c + 1)
            r0 = max(0, int(-max(aN, bN) / mym) - pad_r); r1 = min(H, int(-min(aN, bN) / mym) + pad_r + 1)
            if c0 >= c1 or r0 >= r1: continue
            cc, rr = np.meshgrid(np.arange(c0, c1), np.arange(r0, r1))
            pE = (cc + 0.5) * mxm; pN = -(rr + 0.5) * mym
            t = ((pE - aE) * dE + (pN - aN) * dN) / L2
            # a way's own ends do not sweep round: past an end the change fades over END_R (Beachy Head's way ends at the
            # point); a cell nearest a joint inside the way takes the joint (with a limit on t it lost the short segments' corners)
            ext = END_R / L
            lo = -ext if i == 0 else -np.inf; hi = 1.0 + ext if i == n - 2 else np.inf   # a joint: its nearest point is the vertex
            past = np.maximum(-t if i == 0 else 0.0 * t, (t - 1) if i == n - 2 else 0.0 * t) * L
            tc = np.clip(t, 0, 1)
            qE = aE + tc * dE; qN = aN + tc * dN
            d = np.hypot(pE - qE, pN - qN)
            cr = dE * (pN - aN) - dN * (pE - aE)          # > 0: the cell is on the way's LEFT, the cliff's top
            sub = best[r0:r1, c0:c1]
            upd = (t >= lo) & (t <= hi) & (d < reach) & (d < sub)
            if not upd.any(): continue
            sub[upd] = d[upd]
            side[r0:r1, c0:c1][upd] = np.where(cr[upd] > 0, 1, -1)
            wgt[r0:r1, c0:c1][upd] = np.clip(1.0 - past[upd] / END_R, 0.0, 1.0)
            QE[r0:r1, c0:c1][upd] = qE[upd]; QN[r0:r1, c0:c1][upd] = qN[upd]
            nE[r0:r1, c0:c1][upd] = -dN / L; nN[r0:r1, c0:c1][upd] = dE / L     # the left normal, toward the top
    # every mapped cliff line, closed ways included: a ray that crosses a SECOND line has left this face for another
    from PIL import ImageDraw
    cm = Image.new('L', (W, H), 0); dr = ImageDraw.Draw(cm)
    for g in ways:
        dr.line([((p['lon'] - a.lon0) / (a.lon1 - a.lon0) * W - 0.5, (a.lat1 - p['lat']) / (a.lat1 - a.lat0) * H - 0.5) for p in g], fill=1, width=1)
    CM = np.asarray(cm).astype(bool)
    def on_line(Em, Nm):
        c = np.clip((Em / mxm).astype(int), 0, W - 1); r = np.clip((-Nm / mym).astype(int), 0, H - 1)
        return CM[r, c]
    near = np.isfinite(best)
    ys, xs = np.nonzero(near)
    q_e, q_n, n_e, n_n, dd, sd, wt = QE[ys, xs], QN[ys, xs], nE[ys, xs], nN[ys, xs], best[ys, xs], side[ys, xs], wgt[ys, xs]
    # the sea at the foot, read from each cell: its own distance to the water. A ray along the line's normal decided it per
    # cell at first, and where the normal ran oblique to the shore one cell missed the water its neighbours found and stood
    # as a 68 m spike in a 1 m beach under White Nothe. A foot cell lies between the line and the sea when the line, the cell
    # and the water are within FOOT_R in sum; a top cell's line is a sea cliff when the water is within FOOT_R past the line.
    slack = 1.5 * max(mxm, mym)
    # r479: with --foreshore the intertidal ground is water here. Without it, the flat's dry cells in front of Cap Blanc-Nez and Cap
    # Gris-Nez decided whether those were sea cliffs: when r479 took the pockets between the coastline and the flat into the flat,
    # the flat in front of them dried, none of r454's 40 face cells was drawn, and the smear came back 64 m high.
    fore = (px[..., 2] == 255) if a.foreshore else np.zeros((H, W), bool)
    dW = chamfer((e <= 0) | fore, mxm, mym, int(math.ceil((2 * reach + slack) / min(mxm, mym))) + 2)[ys, xs]
    wet_at = np.where(sd < 0, dd + dW, dW - dd)          # the line-to-water distance each cell implies
    sea = np.where(sd < 0, dd + dW <= FOOT_R + slack, dW <= dd + FOOT_R + slack)
    # r454: a stepped cliff. Branscombe's Hooken landslip, White Nothe and the Isle of Wight's Undercliff stand as a terrace
    # 30-100 m high between two scarps OSM maps separately; read from the lower line, the ground behind it is the upper
    # plateau, and the first pass raised the terrace 100 m and lowered it to the beach. A ray from 45 m on (past its own line)
    # that meets another mapped line before its sample, or before the water, leaves the cell alone.
    stepT = np.zeros(len(ys), bool); stepF = np.zeros(len(ys), bool)
    for s in np.arange(45.0, TOP_R + 90.1, 15.0):
        stepT |= on_line(q_e + n_e * s, q_n + n_n * s)
    for s in np.arange(45.0, FOOT_R + 0.1, 15.0):
        stepF |= on_line(q_e - n_e * s, q_n - n_n * s) & (s < wet_at - slack)
    # r454: a face, not a bank. OSM maps rock banks a few metres high on gentle shore (Salamis, Perama), and there the ground
    # behind the line is the shore's own slope, 15 per cent, which the first pass raised by 10 m and which moved the drawn shore
    # 10 m out at the end of the Persian line. A smear is a face's: the ground behind it must stand FACE_H or more over the
    # sea, at FACE_G or more per metre across the zone from the sample to the water.
    h0_ = samp(q_e + n_e * TOP_R, q_n + n_n * TOP_R)
    face = np.isfinite(h0_) & (h0_ >= FACE_H) & (h0_ >= FACE_G * (TOP_R + np.maximum(wet_at, 0)))
    sea_t = sea & ~stepT & face; sea_f = sea & ~stepF & face
    h0 = samp(q_e + n_e * TOP_R, q_n + n_n * TOP_R)
    h1 = samp(q_e + n_e * (TOP_R + 90), q_n + n_n * (TOP_R + 90))
    g = np.minimum((h0 - h1) / 90.0, 0.0)           # ground rising inland keeps its own grade; ground rising toward the line is carried flat
    out = e.copy(); ch = np.zeros((H, W), np.int8)
    hc = e[ys, xs]
    top = sea_t & (sd > 0) & (dd < TOP_R) & (hc > 0) & np.isfinite(h0) & np.isfinite(h1) & (h0 > FOOT_H)
    hT = h0 + g * (TOP_R - dd)
    rise = top & (hT > hc)
    hT = hc + wt * (hT - hc)
    rise = rise & (hT > hc + 0.05)
    out[ys[rise], xs[rise]] = hT[rise]; ch[ys[rise], xs[rise]] = 1
    # one cell of slack past the first water: a normal oblique to the shore finds the water before a cell beside the ray
    foot = sea_f & (sd < 0) & (hc > FOOT_H + 0.05) & ~fore[ys, xs]
    hF = hc + wt * (FOOT_H - hc)
    foot = foot & (hF < hc - 0.05)
    out[ys[foot], xs[foot]] = hF[foot]; ch[ys[foot], xs[foot]] = -1
    # Where several mapped lines interleave (Bat's Head, Durdle Door) neighbouring cells take different lines and the pass
    # left single-cell spikes: a 24 m cell raised to 121 m beside one left at 73 m. A 3x3 median over the changed cells keeps
    # a step (the face) and removes a one-cell spike. A land cell stays at FOOT_H or above.
    P9 = np.pad(out, 1, mode='edge')
    med = np.median(np.stack([P9[1 + dy:1 + dy + H, 1 + dx:1 + dx + W] for dy in (-1, 0, 1) for dx in (-1, 0, 1)]), axis=0)
    m = ch != 0
    spk = m & (np.abs(med - out) > 20)
    out[m] = np.maximum(med[m], FOOT_H)
    print(f'  median over the changed cells: {int(spk.sum())} moved more than 20 m')
    ha = mxm * mym / 1e4
    print(f'{a.inp}: {len(ways)} cliff ways, {len(opn)} open; {int(near.sum())} cells abreast of one within {reach:.0f} m; '
          f'sea cliffs touch {int((sea & (sd != 0)).sum())}; stepped (another line crossed) {int((sea & (stepT | stepF)).sum())}')
    print(f'  top side raised to the ground behind the smear: {int(rise.sum())} cells, mean +{np.mean(hT[rise] - hc[rise]) if rise.any() else 0:.1f} m, '
          f'max +{np.max(hT[rise] - hc[rise]) if rise.any() else 0:.1f} m')
    print(f'  foot side lowered to {FOOT_H:.0f} m: {int(foot.sum())} cells ({foot.sum() * ha:.0f} ha), mean -{np.mean(hc[foot] - hF[foot]) if foot.any() else 0:.1f} m')
    assert ((out > 0) == (e > 0)).all(), 'a cell changed between land and water'
    v = np.clip(np.round((out + 11000) / 20000 * 65535), 0, 65535).astype(np.int64)
    o = px.astype(np.uint8).copy()
    o[m, 0] = (v[m] >> 8); o[m, 1] = (v[m] & 255)
    Image.fromarray(o).convert(mode).save(a.out, optimize=True)
    if a.mask: np.save(a.mask, ch)


def chamfer(src, mx, my, n):
    """distance in metres from every cell to the nearest True cell of src, by n rounds of 8-neighbour relaxation
    (osm-coast-cut.py's, bounded: beyond n cells it is inf)"""
    H, W = src.shape
    d = np.where(src, 0.0, np.inf)
    steps = [(dy, dx, math.hypot(dx * mx, dy * my)) for dy in (-1, 0, 1) for dx in (-1, 0, 1) if dy or dx]
    for _ in range(n):
        nn = d.copy()
        for dy, dx, w in steps:
            sh = np.full((H, W), np.inf)
            sh[max(dy, 0):H + min(dy, 0), max(dx, 0):W + min(dx, 0)] = d[max(-dy, 0):H + min(-dy, 0), max(-dx, 0):W + min(-dx, 0)]
            np.minimum(nn, sh + w, out=nn)
        if np.array_equal(nn, d): break
        d = nn
    return d


if __name__ == '__main__':
    main()
