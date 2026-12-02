# afs.py for a volume too full to truncate: a verified compressed copy on the RAM disk and the zip's own member
# (CRC read through) exist before the tile's directory entry is taken away and written again.
import sys, os, zlib, struct, ctypes, time, zipfile
sys.path.insert(0, '/Volumes/shipram')
import afs
from concurrent.futures import ThreadPoolExecutor
ALG, TYP, RAW = {'lzvn': (0x900, 8, b'\x06'), 'lzfse': (0x801, 12, b'\xff')}[sys.argv[1]]

def pack(b):
    o = ctypes.create_string_buffer(len(b) + 4096)
    n = afs.Z.compression_encode_buffer(o, len(b) + 4096, b, len(b), None, ALG)
    return o.raw[:n] if 0 < n < len(b) else RAW + b

def blob(d):
    mv = memoryview(d)
    with ThreadPoolExecutor(6) as ex:
        z = list(ex.map(lambda i: pack(bytes(mv[i:i+65536])), range(0, len(d), 65536)))
    off = 4*(len(z) + 1); tab = [off]
    for b in z: off += len(b); tab.append(off)
    return struct.pack('<%dI' % len(tab), *tab) + b''.join(z)

def create(p, n, body):
    open(p, 'wb').close()
    with open(p + '/..namedfork/rsrc', 'wb') as f: f.write(body)
    if afs.C.setxattr(p.encode(), b'com.apple.decmpfs', ctypes.c_char_p(struct.pack('<4sIQ', b'fpmc', TYP, n)), 16, 0, 0x20):
        raise OSError(ctypes.get_errno(), 'setxattr')
    os.chflags(p, 0x20)

def same(p, d):
    with open(p, 'rb') as f: return f.read() == d

def free():
    s = os.statvfs('/System/Volumes/Data'); return s.f_bavail*s.f_frsize//10**6

mode, args = sys.argv[2], sys.argv[3:]
if mode == 'test':
    for src in args:
        d = open(src, 'rb').read(); b = blob(d); p = src + '.' + sys.argv[1]
        create(p, len(d), b); print(sys.argv[1], src, len(d)//1000, len(b)//1000, same(p, d), hex(os.stat(p).st_flags), flush=True)
else:
    z = zipfile.ZipFile(args[0]); ram = args[1]
    for p in args[2:]:
        st = os.stat(p)
        if st.st_flags & 0x20: print('already', p); continue
        d = open(p, 'rb').read(); i = z.getinfo(os.path.basename(p)); c = 0
        with z.open(i) as f:
            while q := f.read(1 << 22): c = zlib.crc32(q, c)
        if i.file_size != len(d) or c != zlib.crc32(d): print('REFUSED', p); continue
        b = blob(d)
        if len(b) > 0.85*len(d): print('poor', len(b)/len(d)); continue
        k = os.path.join(ram, 'keep');
        if os.path.exists(k): os.unlink(k)
        create(k, len(d), b)
        if not same(k, d): print('RAM copy differs, stopped'); sys.exit(1)
        print('safe in RAM and in the zip', len(b)//10**6, 'MB', flush=True)
        os.unlink(p)
        for _ in range(60):
            if free() > len(b)//10**6 + 250: break
            time.sleep(1)
        print('free', free(), flush=True)
        try:
            create(p, len(d), b); good = same(p, d)
        except OSError as e: good = False; print('ERR', e, flush=True)
        if not good:
            print('NOT WRITTEN BACK; the RAM copy is', k, flush=True); sys.exit(1)
        os.utime(p, (st.st_atime, st.st_mtime)); os.chmod(p, st.st_mode & 0o7777)
        print('ok', p[-44:], os.stat(p).st_blocks*512//10**6, 'MB; free', free(), flush=True)
        os.unlink(k)
