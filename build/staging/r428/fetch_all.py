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
STALE=[]
SRC='GEBCO 2026, 15 arc seconds'
print(SRC)
for b in D['battles']:
    if not b.get('campaign'): continue
    sh=b.get('shore'); P=None
    if sh:
        a=np.asarray(Image.open(R+'web/'+sh['src']).convert('RGB')).astype(float); P=(a[...,0]*256+a[...,1])/65535*20000-11000
    def elev(lo,la):
        if P is not None:
            u=(lo-sh['lon0'])/(sh['lon1']-sh['lon0']); v=(sh['lat1']-la)/(sh['lat1']-sh['lat0'])
            if 0<=u<1 and 0<=v<1: return P[int(v*P.shape[0]),int(u*P.shape[1])],True
        return gebco(lo,la),False
    print(b['id'])
    for d in b['campaign']:
        num=den=0; dep=[]
        LA,LO,off=d['lat'],d['lon'],0
        ck=math.cos(math.radians(LA)); C=[(0,0)]+sorted([(x,y) for x in range(-40,41) for y in range(-40,41)],key=lambda q:q[0]**2+q[1]**2)
        for x,y in (C if elev(LO,LA)[0]>0 or elev(LO,LA+.0018)[0]>0 and elev(LO,LA-.0018)[0]>0 else C[:0]):            # a position on land (a harbour, a town) is taken to the nearest water 600 m from any shore
            if all(elev(LO+(x*.25+u)/111.3/ck,LA+(y*.25+v)/111.1)[0]<=0 for u,v in ((0,0),(.6,0),(-.6,0),(0,.6),(0,-.6))): LO+=x*.25/111.3/ck; LA+=y*.25/111.1; off=math.hypot(x,y)*.25; break
        for k in range(-7,8):
            al=math.radians(6*k); br=math.radians(d['w'])+al; s=0; step=60; F=0; la0,lo0=math.radians(LA),math.radians(LO)
            while s<800e3:
                st=60 if s<40e3 else 400; s+=st; a=s/RE
                la=math.asin(math.sin(la0)*math.cos(a)+math.cos(la0)*math.sin(a)*math.cos(br)); lo=lo0+math.atan2(math.sin(br)*math.sin(a)*math.cos(la0),math.cos(a)-math.sin(la0)*math.sin(la))
                e,_=elev(math.degrees(lo),math.degrees(la))
                if e>0 and s>300: break
                F=s
                if s<100e3: dep.append((-gebco(math.degrees(lo),math.degrees(la)),st))
            num+=F*math.cos(al)**2; den+=math.cos(al)
        X=num/den; dd=[(max(0,q),w) for q,w in dep]; dm=sum(q*w for q,w in dd)/max(1,sum(w for _,w in dd))
        nf=float('%.3g'%(X/1000)); nd=float('%.2g'%max(dm,1)); STALE.append((b['id'],d['d'],d.get('fetch'),nf,d.get('depth'),nd)); d['fetch']=nf; d['depth']=nd
        print('  ',d['d'],d['w'],d['f'],'fetch %.1f km depth %.0f m, moved %.1f km'%(d['fetch'],d['depth'],off))
    b['seaProvenance']=f"Fetch (km) and depth (m) per day measured from the fleet's own position along rays to 42 degrees either side of the recorded wind (Saville 1954), on the battle's shore patch and {SRC}, stopped at 800 km; a position on land is first taken to the nearest water; depth is the mean over the first 100 km of water. Present-day soundings. How long each wind had blown is not recorded: 12 hours is taken for every day, a class figure."
if '--write' in sys.argv:
    s=json.dumps(D,ensure_ascii=False,separators=(',',':'))
    if raw.endswith('\n'): s+='\n'
    open(sys.argv[2],'w').write(s)

for q in STALE:
    if q[2]!=q[3] or q[4]!=q[5]: print('STALE',q)
print('days',len(STALE))
