# r397: the share of the sea SEA_FRAG whitens, at pixels of every width, against Monahan. The crest and the patch are averaged over the pixel
# by the law the shader uses (seen / patchSeen), the rest is the tail.
import numpy as np
exec(open('/Users/augustgweon/Ships/build/staging/r396/scripts/measure.py').read().split("X=rng")[0].replace('N=400000','N=150000'))
X=rng.uniform(-4000,4000,N); Z=rng.uniform(-4000,4000,N); n=fbm(X*.055,Z*.055); st=ss(.36,.62,fbm(X*.9,Z*.9))
import math
T8=[(-.56,-.83,63.04,.18),(-.87,-.5,72.52,.18),(-.47,-.88,43.64,.33),(-.84,-.54,50.2,.33),(-.24,-.97,25.53,.26),(-.95,-.33,29.36,.26),(.05,-1,9.82,.14),(-1,-.07,11.3,.14)]
W4=T8;FL=[1e9]*8
for U in (12.3,):
    if 0: pass
    A=[w[3] for w in W4]; W=3.84e-6*U**3.41; w=np.clip(W/.485,1e-5,.4); t=np.sqrt(-2*np.log(w))
    cut=t-(2.515517+t*(.802853+t*.010328))/(1+t*(1.432788+t*(.189269+t*.001308))); r=[]
    for fr in (.05,1,3,6,10,20,60):
        crest=0;va=0;vs=0
        for (dx,dz,L,_),a in zip(W4,A):
            d=np.hypot(dx,dz); k=2*np.pi/L; s=1-ss(.9,5,k*fr*.8); crest=crest+a*s*np.sin(k*(dx*X+dz*Z)/d); va+=a*a/2; vs+=a*a/2*s*s
        ps=1-ss(.5,2,.055*fr); sh=.36*vs/va+.64*ps*ps; hi=.6*crest/np.sqrt(va)+.8*(n-.485)/.123*ps
        o=((cut+(.823*cut+.306-cut)*sh)-hi)/np.sqrt(1-sh+.0034); T=.5*np.exp(-.717*abs(o)-.416*o*o); f=np.where(o>0,T,1-T)*.485
        r.append('%g m %.2f%%'%(fr,100*f.mean()))
    print('U %.1f Monahan %.2f%% |'%(U,100*W),'  '.join(r))
