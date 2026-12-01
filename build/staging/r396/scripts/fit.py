src=open('/Users/augustgweon/Ships/build/staging/r396/scripts/measure.py').read().split('for U in')[0]
exec(src)
from numpy import sqrt
P=[]
for U in (4,5,6,7,8,9,10,12.3,15):
    A=[w[3]*max(f,min(4.2,U*U/49)) for w,f in zip(W4,FL)]; s=0
    for (dx,dz,L,_),a in zip(W4,A):
        d=np.hypot(dx,dz); s=s+a*np.sin(2*np.pi/L*(dx*X+dz*Z)/d)
    sig=np.sqrt(sum(a*a for a in A)/2); hi=.6*s/sig+.8*(n-.485)/.123; k=ss(.36,.62,st)
    W=3.84e-6*U**3.41; w=W/.485; t=np.sqrt(-2*np.log(w))
    q=t-(2.515517+t*(.802853+t*.010328))/(1+t*(1.432788+t*(.189269+t*.001308)))
    lo,hi_=-1,5
    for _ in range(40):
        m=(lo+hi_)/2; f=(ss(m-.1,m+.1,hi)*k).mean()
        if f>W: lo=m
        else: hi_=m
    P.append((q,m)); print(U,'W %.3f%% normal cut %.3f fitted cut %.3f'%(100*W,q,m))
P=np.array(P); print(np.polyfit(P[:,0],P[:,1],1))
