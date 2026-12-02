# Transparent APFS compression (decmpfs type 8: LZVN, 64 KB blocks in the resource fork, as ditto writes it) for
# files ditto will not take. The bytes read back are compared with the copy held in memory; on a mismatch they
# are written back whole. No file is removed.
import sys, os, zlib, struct, ctypes
from concurrent.futures import ThreadPoolExecutor
C = ctypes.CDLL(None, use_errno=True)
Z = ctypes.CDLL('/usr/lib/libcompression.dylib')
C.setxattr.argtypes = [ctypes.c_char_p, ctypes.c_char_p, ctypes.c_char_p, ctypes.c_size_t, ctypes.c_uint32, ctypes.c_int]
C.removexattr.argtypes = [ctypes.c_char_p, ctypes.c_char_p, ctypes.c_int]
Z.compression_encode_buffer.argtypes = [ctypes.c_void_p, ctypes.c_size_t, ctypes.c_char_p, ctypes.c_size_t, ctypes.c_void_p, ctypes.c_int]
Z.compression_encode_buffer.restype = ctypes.c_size_t
B = 65536

def pack(b):
    o = ctypes.create_string_buffer(len(b) + 4096)
    n = Z.compression_encode_buffer(o, len(b) + 4096, b, len(b), None, 0x801)
    return o.raw[:n] if 0 < n < len(b) else b'\xff' + b

def squeeze(p, ok):
    st = os.stat(p)
    if st.st_flags & 0x20:
        print('already', p, flush=True); return
    with open(p, 'rb') as f: d = f.read()
    if not ok(d):
        print('REFUSED, no second copy', p, flush=True); return
    mv = memoryview(d)
    with ThreadPoolExecutor(6) as ex:
        z = list(ex.map(lambda i: pack(bytes(mv[i:i+B])), range(0, len(d), B)))
    off = 4*(len(z) + 1); tab = [off]
    for b in z:
        off += len(b); tab.append(off)
    if off > 0.85*len(d):
        print('poor', p, flush=True); return
    raw = ctypes.c_char_p(struct.pack('<4sIQ', b'fpmc', 12, len(d)))
    good = False
    k = '/Volumes/shipram/keep'
    if len(d) < 1.5e8:
        with open(k, 'wb') as f: f.write(d)
    try: os.truncate(p, 0)
    except OSError as e:
        print('untouched, truncate refused', p[-50:], e, flush=True); return
    try:
        with open(p + '/..namedfork/rsrc', 'wb') as f:
            f.write(struct.pack('<%dI' % len(tab), *tab)); f.writelines(z)
        if C.setxattr(p.encode(), b'com.apple.decmpfs', raw, 16, 0, 0x20):
            raise OSError(ctypes.get_errno(), 'setxattr')
        os.chflags(p, st.st_flags | 0x20)
        with open(p, 'rb') as f: good = f.read() == d
        if not good: print('MISMATCH', flush=True)
    except Exception as e:
        print('ERR', e, flush=True)
    if not good:
        os.chflags(p, st.st_flags & ~0x20)
        C.removexattr(p.encode(), b'com.apple.decmpfs', 0x20)
        C.removexattr(p.encode(), b'com.apple.ResourceFork', 0x20)
        with open(p, 'wb') as f: f.write(d)
        with open(p, 'rb') as f: print('RESTORED', p, f.read() == d, flush=True)
        sys.exit(1)
    os.utime(p, (st.st_atime, st.st_mtime))
    print('ok', p[-60:], len(d)//10**3, 'KB ->', os.stat(p).st_blocks*512//10**3, flush=True)

if __name__ == '__main__':
    if sys.argv[1] == '--zip':
        import zipfile
        Q = zipfile.ZipFile(sys.argv[2])
        for p in sys.argv[3:]:
            def ok(d, p=p):
                i = Q.getinfo(os.path.basename(p)); c = 0
                if i.file_size != len(d): return False
                with Q.open(i) as f:      # reads the member through, so the zip's own copy is proved good
                    while b := f.read(1 << 22): c = zlib.crc32(b, c)
                return c == zlib.crc32(d)
            squeeze(p, ok)
    else:
        for p in sys.argv[1:]: squeeze(p, lambda d: True)
