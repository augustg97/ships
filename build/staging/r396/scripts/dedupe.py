# Byte-identical untracked files share their blocks (APFS clone, cp -c). No file is removed or changed.
import subprocess,os,filecmp,hashlib,collections
R='/Users/augustgweon/Ships'
o=subprocess.run(['git','-C',R,'ls-files','-o','-z','build/staging','Research/baselines'],capture_output=True).stdout.decode().split('\0')
by=collections.defaultdict(list)
for f in o:
    p=os.path.join(R,f)
    if os.path.isfile(p) and not os.path.islink(p) and '/r396/' not in p and '_current' not in p:
        st=os.stat(p)
        if st.st_size>100000 and st.st_nlink==1: by[st.st_size].append(p)
n=0;sv=0
for s,ps in by.items():
    if len(ps)<2: continue
    seen={}
    for p in ps:
        h=hashlib.md5(open(p,'rb').read()).digest()
        if h not in seen: seen[h]=p; continue
        t=p+'.r396cl'; st=os.stat(p)
        if subprocess.run(['cp','-c',seen[h],t]).returncode==0 and filecmp.cmp(p,t,shallow=False):
            os.utime(t,(st.st_atime,st.st_mtime)); os.replace(t,p); n+=1; sv+=s
        elif os.path.exists(t): os.unlink(t)
print(n,sv/1e6,flush=True)
