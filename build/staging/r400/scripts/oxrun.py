# Lossless: untracked captures re-encoded, pixels compared before the swap. Nothing removed.
import oxipng,os,io,time,sys
from PIL import Image
from multiprocessing import Pool
R='/Users/augustgweon/Ships/'
import subprocess
def one(p):
    try:
        st=os.stat(p); b=open(p,'rb').read(); o=oxipng.optimize_from_memory(b,level=2)
        if len(o)>len(b)*0.95: return 0
        A=Image.open(io.BytesIO(b)); B=Image.open(io.BytesIO(o))
        if A.convert('RGBA').tobytes()!=B.convert('RGBA').tobytes(): return 0
        t=p+'.r400x'; open(t,'wb').write(o); os.utime(t,ns=(st.st_atime_ns,st.st_mtime_ns)); os.replace(t,p)
        return len(b)-len(o)
    except Exception as e: return 0
if __name__=='__main__':
    fs=[]
    for d,_,ff in os.walk(R+'Research/baselines/_spin'):
        for f in ff:
            p=os.path.join(d,f)
            if f.endswith('.png') and not os.path.islink(p) and os.stat(p).st_nlink==1 and os.path.getsize(p)>2e6: fs.append(p)
    fs.sort(key=lambda p:-os.path.getsize(p)); t0=time.time(); s=n=0
    print(len(fs),flush=True)
    with Pool(3) as P:
        for v in P.imap_unordered(one,fs):
            s+=v; n+=1
            if n%10==0: print(n,s/1e6,round(time.time()-t0),flush=True)
            if time.time()-t0>float(sys.argv[1]): P.terminate(); break
