# Two numbers behind the shaders: the share of the sea that SEA_FRAG's breaker law whitens, against Monahan's, and what DECK_FRAG's
# filtered seam gives at every footprint, against the seam's own mean. Both re-written here from the GLSL, line for line.
import numpy as np
rng=np.random.default_rng(1); N=400000
frac=lambda x:x-np.floor(x)
def h(x,y): return frac(np.sin(x*127.1+y*311.7)*43758.5453)
def noise(x,y):
    i,j=np.floor(x),np.floor(y); f,g=x-i,y-j; u,v=f*f*(3-2*f),g*g*(3-2*g)
    a=h(i,j)+(h(i+1,j)-h(i,j))*u; b=h(i,j+1)+(h(i+1,j+1)-h(i,j+1))*u; return a+(b-a)*v
def fbm(x,y):
    v=0;a=.5
    for _ in range(5): v=v+a*noise(x,y); x=x*2.07; y=y*2.07; a*=.5
    return v
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
W4=[(1,.16,118,1.3),(.82,-.57,61,.72),(.55,.84,27,.31),(-.31,.95,13,.14)]; FL=[.34,.22,0,0]
X=rng.uniform(-4000,4000,N); Z=rng.uniform(-4000,4000,N)
n=fbm(X*.055,Z*.055); print('patch noise: mean %.3f sd %.3f'%(n.mean(),n.std()))
st=fbm(X*.9,Z*.9); print('streak share white: %.3f'%ss(.36,.62,st).mean())
for U in (4,7,9,12.3,15):
    A=[w[3]*max(f,min(4.2,U*U/49)) for w,f in zip(W4,FL)]
    s=0
    for (dx,dz,L,_),a in zip(W4,A):
        d=np.hypot(dx,dz); s=s+a*np.sin(2*np.pi/L*(dx*X+dz*Z)/d)
    sig=np.sqrt(sum(a*a for a in A)/2)
    W=3.84e-6*U**3.41; w=np.clip(W/.485,1e-5,.4); t=np.sqrt(-2*np.log(w))
    cut=t-(2.515517+t*(.802853+t*.010328))/(1+t*(1.432788+t*(.189269+t*.001308)))
    cut=.823*cut+.306; hi=.60*s/sig+.80*(n-.485)/.123
    f=ss(cut-.10,cut+.10,hi)*ss(.36,.62,st)
    old=ss(.35,.95,s/.9)*ss(6,14,U)*ss(.42,.78,st)
    print('U %.1f  Monahan %.3f%%  drawn %.3f%%  before r396 %.2f%%'%(U,100*W,100*f.mean(),100*old.mean()))
def cov(d,hw,f,p):
    f=np.clip(f,.002,p); c=np.clip((np.minimum(d+f/2,hw)-np.maximum(d-f/2,-hw))/f,0,1); e=p-d
    return np.minimum(1,c+np.clip((np.minimum(e+f/2,hw)-np.maximum(e-f/2,-hw))/f,0,1))
p=.15; d=np.linspace(0,p/2,20001)
for f in (.002,.01,.03,.08,.15,1): c=cov(d,.0075,f,p); print('seam, pixel %.3f m: mean %.4f (true %.4f) darkest %.3f lightest %.3f'%(f,c.mean(),.015/p,c.max(),c.min()))
