# Transparent, lossless APFS compression of untracked text snapshots. No file is removed: each is
# replaced by a byte-identical compressed copy, checked before the swap.
import subprocess,os,filecmp,time,sys
R='/Users/augustgweon/Ships'
o=subprocess.run(['git','-C',R,'ls-files','-o','-z','build/staging'],capture_output=True).stdout.decode().split('\0')
fs=[]
for f in o:
    p=os.path.join(R,f)
    if f.endswith(('.js','.json','.txt','.md','.svg','.html','.glsl')) and os.path.isfile(p) and not os.path.islink(p):
        st=os.stat(p)
        if st.st_size>30000 and st.st_nlink==1 and st.st_blocks*512>st.st_size*0.8: fs.append((st.st_size,p))
fs.sort(reverse=True); print(len(fs),sum(s for s,_ in fs)/1e6)
t0=time.time(); saved=0; n=0; bad=0
for s,p in fs:
    if time.time()-t0>float(sys.argv[1]): print('time'); break
    t=p+'.r396cmp'
    r=subprocess.run(['ditto','--noclone','--hfsCompression',p,t],capture_output=True)
    if r.returncode or not filecmp.cmp(p,t,shallow=False):
        bad+=1
        if os.path.exists(t): os.unlink(t)      # this script's own temporary
        continue
    saved+=os.stat(p).st_blocks*512-os.stat(t).st_blocks*512; os.replace(t,p); n+=1
print(n,bad,saved/1e6)
