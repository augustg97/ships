# Byte-identical files across build/, docs/, web/ share their blocks (APFS clone). No file is removed or changed.
import subprocess,os,filecmp,hashlib,collections
R='/Users/augustgweon/Ships'
by=collections.defaultdict(list)
for top in ['web','docs','build','Research']:
    for d,ds,fs in os.walk(os.path.join(R,top)):
        if '/_current' in d or 'r400' in d or os.path.islink(d): continue
        for f in fs:
            p=os.path.join(d,f)
            if os.path.islink(p): continue
            st=os.stat(p)
            if st.st_size>20000 and st.st_nlink==1: by[st.st_size].append(p)
n=0;sv=0
for s,ps in by.items():
    if len(ps)<2: continue
    seen={}
    for p in ps:
        h=hashlib.md5(open(p,'rb').read()).digest()
        if h not in seen: seen[h]=p; continue
        t=p+'.r400cl'; st=os.stat(p)
        if subprocess.run(['cp','-c',seen[h],t]).returncode==0 and filecmp.cmp(p,t,shallow=False):
            os.utime(t,(st.st_atime,st.st_mtime)); os.replace(t,p); n+=1; sv+=s
        elif os.path.exists(t): os.unlink(t)
print(n,sv/1e6,flush=True)
