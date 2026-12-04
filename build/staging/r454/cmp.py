import sys, numpy as np
from PIL import Image
S='build/staging/r454'
def dec(p):
    a=np.array(Image.open(p).convert('RGB')).astype(float); return (a[...,0]*256+a[...,1])/65535*20000-11000
patch=sys.argv[1]; lon0,lat0,lon1,lat1=map(float,sys.argv[2:6])
e0=dec(f'{S}/pre/{patch}.png'); e1=dec(f'{S}/steep/{patch}.png'); H,W=e0.shape
for spec in sys.argv[6:]:
    lon,la,lb=map(float,spec.split(','))
    c=int((lon-lon0)/(lon1-lon0)*W); rr=range(int((lat1-la)/(lat1-lat0)*H),int((lat1-lb)/(lat1-lat0)*H))
    print(lon,'pre ',' '.join('%d'%e0[r,c] for r in rr)); print(lon,'post',' '.join('%d'%e1[r,c] for r in rr))
