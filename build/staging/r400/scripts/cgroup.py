# Lossless: each distinct text content under build/ is APFS-compressed once and its identical copies are clones of it. Nothing removed.
import subprocess,os,filecmp,hashlib,collections
R='/Users/augustgweon/Ships/'; g=collections.defaultdict(list)
for top in ['build','docs','Research','web']:
    for d,ds,fs in os.walk(R+top):
        if '/r400' in d: continue
        for f in fs:
            p=os.path.join(d,f)
            if os.path.islink(p) or not f.endswith(('.js','.json','.md','.txt','.html','.log','.npy','.bin','.glsl')): continue
            st=os.stat(p)
            if st.st_size>40000 and st.st_nlink==1 and st.st_blocks*512>st.st_size*0.8: g[hashlib.md5(open(p,'rb').read()).digest()].append(p)
n=bad=0
def put(src,p,cmd):
    global n,bad
    t=p+'.r400c'; st=os.stat(p)
    ok=subprocess.run(cmd+[src,t],capture_output=True).returncode==0 and filecmp.cmp(p,t,shallow=False)
    if ok: os.chmod(t,st.st_mode); os.utime(t,ns=(st.st_atime_ns,st.st_mtime_ns)); os.replace(t,p); n+=1
    else:
        bad+=1
        if os.path.exists(t): os.unlink(t)
    return ok
for ps in sorted(g.values(),key=lambda q:-os.stat(q[0]).st_size):
    if put(ps[0],ps[0],['ditto','--noclone','--hfsCompression']):
        for p in ps[1:]: put(ps[0],p,['cp','-c'])
print(n,bad)
