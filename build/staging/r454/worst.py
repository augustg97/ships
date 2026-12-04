import sys, numpy as np
from PIL import Image
S='build/staging/r454'
def dec(p):
    a=np.array(Image.open(p).convert('RGB')).astype(float); return (a[...,0]*256+a[...,1])/65535*20000-11000
patch=sys.argv[1]; lon0,lat0,lon1,lat1=map(float,sys.argv[2:6])
e0=dec(f'{S}/pre/{patch}.png'); e1=dec(f'{S}/steep/{patch}.png'); H,W=e0.shape; d=e1-e0
for nm,sel in (('raise',np.argsort(-d,axis=None)[:6]),('lower',np.argsort(d,axis=None)[:6])):
    for k in sel:
        y,x=divmod(k,W); print(nm,'%.4f %.4f %.1f -> %.1f'%(lon0+(x+.5)/W*(lon1-lon0), lat1-(y+.5)/H*(lat1-lat0), e0[y,x], e1[y,x]))
print('lowered by >30 m:', (d<-30).sum(), ' raised by >30 m:', (d>30).sum())
