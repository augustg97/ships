"""r402: the ground's climate, for the close-up's land. From CRU CL 2.0 (New, Lister, Hulme and Makin 2002, Climate Research
21:1-25; 10-minute monthly means over land, 1961-1990; Open Database Licence). Three numbers a cell:
  R  the moisture index: a year's rain over the water the air could take up (Thornthwaite's potential evapotranspiration)
  G  the mean of the warmest month, carried to sea level at 6.5 K/km
  B  the mean of the coldest month, the same
Temperatures go to sea level so that the shader brings them back by the height of the ground it draws. Cells of sea are filled
from the nearest land, so a coast has its own land's climate. Out: web/fields/climate.png, 720 x 360, row 0 north."""
import gzip, sys, numpy as np
from PIL import Image
D, OUT = sys.argv[1], sys.argv[2]
W, H = 2160, 1080
def rd(f, cols): return np.loadtxt(gzip.open(f'{D}/{f}', 'rt', encoding='latin-1'), usecols=range(cols), dtype=np.float32)
def grid(a):
    g = np.full((H, W) + a.shape[1:][1:] + ((a.shape[1] - 2,) if a.shape[1] > 3 else ()), np.nan, np.float32)
    r = np.round((90 - a[:, 0]) * 6 - 0.5).astype(int); c = np.round((a[:, 1] + 180) * 6 - 0.5).astype(int) % W
    g[r, c] = a[:, 2:] if a.shape[1] > 3 else a[:, 2]
    return g
T = grid(rd('grid_10min_tmp.dat.gz', 14)); P = grid(rd('grid_10min_pre.dat.gz', 14)); Z = grid(rd('grid_10min_elv.dat.gz', 3))
print(T.shape, P.shape, Z.shape, np.isfinite(T[..., 0]).sum(), np.isfinite(P[..., 0]).sum())
lat = np.radians(90 - (np.arange(H) + 0.5) / 6)[:, None]
days = np.array([31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]); mid = np.cumsum(days) - days / 2
Tp = np.maximum(T, 0); I = np.sum((Tp / 5) ** 1.514, -1)
a = 6.75e-7 * I ** 3 - 7.71e-5 * I ** 2 + 1.792e-2 * I + 0.49239
pet = np.zeros_like(I)
for m in range(12):
    dec = 0.409 * np.sin(2 * np.pi * mid[m] / 365.25 - 1.39)
    N = 24 / np.pi * np.arccos(np.clip(-np.tan(lat) * np.tan(dec), -1, 1))
    pet += 16 * (N / 12) * (days[m] / 30) * (10 * Tp[..., m] / np.maximum(I, 1)) ** a
mi = P.sum(-1) / np.maximum(pet, 120)
zk = np.where(np.isfinite(Z), Z, 0)
warm = T.max(-1) + 6.5 * zk; cold = T.min(-1) + 6.5 * zk
ok = np.isfinite(mi) & np.isfinite(warm)
def box(x, n): return x.reshape(H // n, n, W // n, n).sum((1, 3))
n = 3; w = box(ok.astype(np.float64), n)
F = [np.where(w > 0, box(np.where(ok, v, 0).astype(np.float64), n) / np.maximum(w, 1), np.nan) for v in (np.clip(mi, 0, 3), warm, cold)]
for k in range(400):                                    # the sea takes the land beside it; the Antarctic takes the pole's ice
    hole = ~np.isfinite(F[0])
    if not hole.any() or k == 120: break
    for j in range(3):
        f = np.nan_to_num(F[j]); m = np.isfinite(F[j]).astype(float); s = np.zeros_like(f); c = np.zeros_like(f)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                s += np.roll(np.roll(f * m, dx, 1), dy, 0); c += np.roll(np.roll(m, dx, 1), dy, 0)
        F[j] = np.where(hole & (c > 0), s / np.maximum(c, 1), F[j])
h = H // n; yl = 90 - (np.arange(h) + 0.5) * 180 / h
for j, v in ((0, 1.5), (1, -8.0), (2, -35.0)):
    F[j][yl < -62] = v; F[j] = np.where(np.isfinite(F[j]), F[j], v)
R = np.sqrt(np.clip(F[0], 0, 2.25) / 2.25); G = np.clip((F[1] + 20) / 60, 0, 1); B = np.clip((F[2] + 50) / 85, 0, 1)
im = np.round(np.stack([R, G, B], -1) * 255).astype(np.uint8)
Image.fromarray(im).save(OUT, optimize=True)
def at(la, lo): 
    y, x = int((90 - la) * 2), int((lo + 180) * 2); return f'MI {F[0][y, x]:.2f} warm {F[1][y, x]:.1f} cold {F[2][y, x]:.1f}'
for nm, la, lo in (('Laconia', 36.6, 22.9), ('Tangier', 35.8, -5.5), ('Serra do Mar', -23.8, -45.8), ('Lima', -12, -77), ('Sahara', 25, 10), ('Kent', 51, 0.5), ('Kyushu', 32, 131), ('Spitsbergen', 78, 16), ('Iceland', 64, -19), ('Congo', 0, 18), ('Aden', 13, 45), ('Darwin', -12.5, 131), ('Tierra del Fuego', -54.5, -68), ('Hormuz', 26.5, 56.5), ('Sydney', -33.7, 151), ('Java', -7, 108)): print(nm, at(la, lo))
