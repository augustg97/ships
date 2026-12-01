# Lossless: untracked captures re-encoded, pixels compared before the swap; identical copies become clones of the one. Nothing removed.
import oxipng,os,io,time,sys,hashlib,collections,subprocess,filecmp
from PIL import Image
from multiprocessing import Pool
R='/Users/augustgweon/Ships/'
LOG=R+'build/staging/r401/scripts/oxdone.txt'
def one(ps):
    try:
        p=ps[0]; st=os.stat(p); b=open(p,'rb').read(); o=oxipng.optimize_from_memory(b,level=2)
        if len(o)>len(b)*0.96: return ps,0
        A=Image.open(io.BytesIO(b)); B=Image.open(io.BytesIO(o))
        if A.mode!=B.mode or A.tobytes()!=B.tobytes():
            if A.convert('RGBA').tobytes()!=B.convert('RGBA').tobytes(): return ps,0
        for i,q in enumerate(ps):
            s=os.stat(q); t=q+'.r401x'
            if i==0: open(t,'wb').write(o); src=q
            else: subprocess.run(['cp','-c',src,t],check=True)
            os.utime(t,ns=(s.st_atime_ns,s.st_mtime_ns)); os.replace(t,q)
        return ps,len(b)-len(o)
    except Exception as e: return ps,0
if __name__=='__main__':
    tr=set(subprocess.run(['git','ls-files','-z'],cwd=R,capture_output=True,text=True).stdout.split('\0'))
    done=set(open(LOG).read().split('\n')) if os.path.exists(LOG) else set()
    by=collections.defaultdict(list)
    for top in ['build','Research']:
        for d,_,ff in os.walk(R+top):
            if '/_current' in d or '/r402' in d: continue
            for f in ff:
                p=os.path.join(d,f)
                if f.endswith('.png') and not os.path.islink(p) and p[len(R):] not in tr and os.stat(p).st_nlink==1 and os.path.getsize(p)>3e5: by[hashlib.md5(open(p,'rb').read()).digest()].append(p)
    gs=[g for g in by.values() if g[0] not in done]; gs.sort(key=lambda g:-os.path.getsize(g[0]))
    t0=time.time(); s=n=0; print(len(gs),flush=True)
    with Pool(int(sys.argv[2])) as P, open(LOG,'a') as L:
        for ps,v in P.imap_unordered(one,gs):
            s+=v; n+=1; L.write(ps[0]+'\n'); L.flush()
            if n%20==0: print(n,s/1e6,round(time.time()-t0),flush=True)
            if time.time()-t0>float(sys.argv[1]): P.terminate(); break
