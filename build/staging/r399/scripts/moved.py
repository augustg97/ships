"""r397: the water each campaign day's wind has blown over. From the fleet's own position, rays every 6 degrees to 42 either side of the
wind (Saville 1954), each run upwind until it meets land or 800 km; effective fetch = sum F cos^2 / sum cos. Inside the battle's own
shore patch the patch is read; outside it GEBCO 2026 (15 arc seconds). Depth is the mean along the rays' water, up to 100 km out.
Writes fetch (km) and depth (m) onto the days and seaProvenance onto the battle."""
import json, math, numpy as np, sys
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
R='/Users/augustgweon/Ships/'; RE=6371000.0
raw=open(R+'web/data/battles.json').read(); D=json.loads(raw)
import struct
_T={}
def tile(la0,lo0):
    k='gebco_2026_n%s_s%s_w%s_e%s_geotiff.tif'%(f'{la0+90:.1f}',f'{la0:.1f}',f'{lo0:.1f}',f'{lo0+90:.1f}'); p=R+'data/gebco/'+k
    f=open(p,'rb'); h=f.read(8); assert h[:4]==b'II*\0',h; f.seek(struct.unpack('<I',h[4:])[0]); n=struct.unpack('<H',f.read(2))[0]; g={}
    for _ in range(n): t,ty,c,v=struct.unpack('<HHII',f.read(12)); g[t]=(ty,c,v)
    assert g[259][2]==1,('compressed',g[259]); w,h=g[256][2],g[257][2]; ty,c,v=g[273]; f.seek(v); so=np.frombuffer(f.read(4*c),'<u4') if c>1 else np.array([v])
    assert (np.diff(so)==np.diff(so)[0]).all() if c>1 else True
    print(k,w,h,'strips',c); return np.memmap(p,'<i2','r',int(so[0]),(h,w))
def gebco(lo,la):
    k=(math.floor(la/90)*90,math.floor(lo/90)*90)
    if k not in _T: _T[k]=tile(*k)
    a=_T[k]; return float(a[min(a.shape[0]-1,int((k[0]+90-la)/90*a.shape[0])),min(a.shape[1]-1,int((lo-k[1])/90*a.shape[1]))])
SRC='GEBCO 2026, 15 arc seconds'
print(SRC)
out={}
for b in D['battles']:
    if not b.get('campaign'): continue
    sh=b.get('shore'); P=None
    if sh:
        a=np.asarray(Image.open(R+'web/'+sh['src']).convert('RGB')).astype(float); P=(a[...,0]*256+a[...,1])/65535*20000-11000
    def elev(lo,la):
        if P is not None:
            u=(lo-sh['lon0'])/(sh['lon1']-sh['lon0']); v=(sh['lat1']-la)/(sh['lat1']-sh['lat0'])
            if 0<=u<1 and 0<=v<1: return P[int(v*P.shape[0]),int(u*P.shape[1])]
        return gebco(lo,la)
    for i,d in enumerate(b['campaign']):
        for kx,ky in (('lon','lat'),('elon','elat')):
            LO,LA=d[kx],d[ky]; ck=math.cos(math.radians(LA))
            if not(elev(LO,LA)>0 or elev(LO,LA+.0018)>0 and elev(LO,LA-.0018)>0): continue
            for x,y in sorted([(x,y) for x in range(-60,61) for y in range(-60,61)],key=lambda q:q[0]**2+q[1]**2):
                if all(elev(LO+(x*.25+u)/111.3/ck,LA+(y*.25+v)/111.1)<=0 for u,v in ((0,0),(.6,0),(-.6,0),(0,.6),(0,-.6))):
                    n=(round(LO+x*.25/111.3/ck,4),round(LA+y*.25/111.1,4)); print(b['id'],i,d['d'],kx,(LO,LA),'->',n,round(math.hypot(x,y)*.25,1),'km'); out[f"{b['id']}|{i}|{kx}"]=n; break
json.dump(out,open('moved.json','w'))
