import os, subprocess, sys, shutil, hashlib, time
os.chdir('/Users/augustgweon/Ships')
K = '/Volumes/shipram/moved'; os.makedirs(K, exist_ok=True)
g = lambda *a: subprocess.run(['git', '--no-optional-locks', *a], capture_output=True, text=True).stdout
print('pushed', g('rev-parse', 'HEAD') == g('rev-parse', 'origin/main'), flush=True)
assert g('rev-parse', 'HEAD') == g('rev-parse', 'origin/main')
def blob(p):
    d = open(p, 'rb').read(); return hashlib.sha1(b'blob %d\0' % len(d) + d).hexdigest()
def free():
    s = os.statvfs('/System/Volumes/Data'); return s.f_bavail*s.f_frsize//2**20
seen = {}; pick = []; tot = 0
for l in g('ls-tree', '-r', '-l', 'HEAD', 'build/staging').splitlines():
    meta, p = l.split('\t'); m, t, h, s = meta.split(); s = int(s)
    seen.setdefault(h, []).append((p, s))
for h, v in seen.items():           # one path only, so its blocks are not shared with a clone
    p, s = v[0]
    if len(v) == 1 and s > 800000 and p.endswith('.png') and os.path.isfile(p) and not os.path.islink(p) and os.stat(p).st_nlink == 1:
        pick.append((s, p, h))
pick.sort(reverse=True); moved = []
for s, p, h in pick:
    if tot > 90e6: break
    if blob(p) != h: continue
    q = os.path.join(K, h); shutil.copy2(p, q)
    if blob(q) != h: continue
    moved.append((p, q, h)); tot += s
with open('/Volumes/shipram/moved.txt', 'w') as f: f.writelines('%s\t%s\t%s\n' % m for m in moved)
print(len(moved), 'files', tot//10**6, 'MB copied and checked; free', free(), flush=True)
try:
    for p, q, h in moved: os.unlink(p)
    for _ in range(40):
        if free() > 160: break
        time.sleep(1)
    print('free', free(), flush=True)
    r = subprocess.run([sys.executable, '-B', '/Volumes/shipram/afs.py', '--zip', 'data/gebco/gebco_2026_geotiff.zip', 'data/gebco/gebco_2026_n90.0_s0.0_w0.0_e90.0_geotiff.tif'], capture_output=True, text=True)
    print(r.stdout, r.stderr[-400:], flush=True)
finally:
    bad = 0
    for p, q, h in moved:
        for _ in range(5):
            try:
                if not (os.path.exists(p) and blob(p) == h): shutil.copy2(q, p)
                if blob(p) == h: break
            except OSError as e: print(e, flush=True); time.sleep(2)
        else: bad += 1
    print('put back', len(moved)-bad, 'not', bad, 'free', free(), flush=True)
