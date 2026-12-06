"""r429 (from r397): the water each campaign day's wind has blown over. From the fleet's own position, rays every 6 degrees to 42 either side of the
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

import base64, os
GRIDS=os.environ.get('GRIDS','/Users/augustgweon/Ships/build/staging/r429')   # written by Research/sea-fetch-grids.py
SEA={}
def appgrid(bid):
    """r429: the grids the app holds (grids.py): fine and wide patch, decoded and basin-closed, read as btShoreElev reads them"""
    J=json.load(open(GRIDS+'/grid_%s.json'%bid)); out={}
    for k in ('fine','wide'):
        q=J[k]
        if q is None: out[k]=None; continue
        g=np.frombuffer(base64.b64decode(q['g']),'<f4').reshape(q['H'],q['W']); out[k]=(g,q['W'],q['H'],q['B'])
    out['sea']={k:(int((out[k][0]<=0).sum()) if out[k] is not None else None) for k in ('fine','wide')}
    # r461: the heights as well as the sign. r435 floored 3,036 wide cells near Lepanto's 4 October anchor from -0.1 m to -8 m; no
    # cell changed between land and water, so the sea counts held, but the walk reads land on the bilinear height's sign and its
    # zero crossing moved: the day read 2.13 km where 2.05 was stored. sum of floor(10 h + 0.5), as audit-hulls.js A-SEASHORE sums it.
    out['z']={k:(int(np.floor(out[k][0].astype(np.float64)*10+0.5).sum()) if out[k] is not None else None) for k in ('fine','wide')}
    return out
def gridat(T,lo,la):
    G,W,H,B=T; u=(lo-B['lon0'])/(B['lon1']-B['lon0']); v=(la-B['lat0'])/(B['lat1']-B['lat0'])
    if u<=0 or u>=1 or v<=0 or v>=1: return None
    x=min(W-1.001,max(0,u*W-.5)); y=min(H-1.001,max(0,(1-v)*H-.5)); xi,yi=int(x),int(y); fx,fy=x-xi,y-yi
    a=G[yi,xi]*(1-fx)+G[yi,xi+1]*fx; b=G[yi+1,xi]*(1-fx)+G[yi+1,xi+1]*fx; return float(a*(1-fy)+b*fy)
def appelev(A,lo,la):
    """btShoreElev at mean level (BT.tide 0); None where the app has no patch (btShoreElev's -30 there is not a sounding)"""
    e=gridat(A['wide'],lo,la) if A['wide'] else None; f=gridat(A['fine'],lo,la)
    if f is None: return e
    if A['wide'] is None: return f
    B=A['fine'][3]; m=min(min(lo-B['lon0'],B['lon1']-lo)*111195*math.cos(math.radians(la)),min(la-B['lat0'],B['lat1']-la)*111195)
    t=min(1,max(0,m/1500)); sm=t*t*(3-2*t); ee=-30 if e is None else e; return ee+(f-ee)*sm
NOTE={'lepanto':" On 7 October in the afternoon (the centre), one of the fifteen rays crosses Cape Mounda, the south-east point of Cephalonia, where the wide patch (cells of about 150 m) draws water and GEBCO draws 300 m of land. That ray runs on to 800 km and raises the day's fetch from 69 km to 111 km. A force-2 wind that has blown 12 hours makes the same sea at either fetch, so the drawn waves do not depend on it."}
STALE=[]
SRC='GEBCO 2026, 15 arc seconds'
print(SRC)
for b in D['battles']:
    if not b.get('campaign'): continue
    sh=b.get('shore'); APP=None
    if sh: APP=appgrid(b['id']); SEA[b['id']]=APP['sea']
    def elev(lo,la):
        if APP is not None:
            e=appelev(APP,lo,la)
            if e is not None: return e,True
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
                if s<100e3: dep.append((-gebco(math.degrees(lo),math.degrees(la)),st))   # r429: the patches floor water at -8 m (Research shore builder), so depth is GEBCO's along the water the app draws
            num+=F*math.cos(al)**2; den+=math.cos(al)
        X=num/den; dd=[(max(0,q),w) for q,w in dep]; dm=sum(q*w for q,w in dd)/max(1,sum(w for _,w in dd))
        nf=float('%.3g'%(X/1000)); nd=float('%.2g'%max(dm,1)); STALE.append((b['id'],d['d'],d.get('fetch'),nf,d.get('depth'),nd)); d['fetch']=nf; d['depth']=nd
        print('  ',d['d'],d['w'],d['f'],'fetch %.1f km depth %.0f m, moved %.1f km'%(d['fetch'],d['depth'],off))
    if sh: b['seaShore']={'fine':SEA[b['id']]['fine'],'wide':SEA[b['id']]['wide'],'zFine':APP['z']['fine'],'zWide':APP['z']['wide'],'pts':sum((i+1)*(math.floor(d['lon']*1e5+.5)+3*math.floor(d['lat']*1e5+.5)) for i,d in enumerate(b['campaign']))}   # r429 A-SEASHORE: what this was measured on
    b['seaProvenance']=(f"Fetch (km) and depth (m) for each day are measured from the fleet's position. Fifteen rays are run upwind, every 6 degrees to 42 degrees either side of the recorded wind, until each meets land or reaches 800 km, and the fetch is their weighted mean (Saville 1954). "
        f"Land is the battle's shore as the app draws it at mean sea level: the fine patch, the wide patch around it, and low ground not joined to the sea, which the app raises to land. Past the patches it is {SRC}. A position on land is first moved to the nearest water. "
        f"Depth is GEBCO's mean over the first 100 km of the rays' water; the shore patches carry no soundings: their water stands at an 8 m floor, and the lagoons and creeks the cut joins behind narrow mouths at a stated 2 m (shore.bed). The soundings are present-day. How long each wind had blown is not recorded: 12 hours is taken for every day. "
        f"Measured in r429 by Research/sea-fetch.py on the grids Research/sea-fetch-grids.py reads out of the page; seaShore records what they were measured on, and the audit (A-SEASHORE) convicts when the shore or a day's position has changed since."
        + NOTE.get(b['id'],''))
if '--write' in sys.argv:
    s=json.dumps(D,ensure_ascii=False,separators=(',',':'))
    if raw.endswith('\n'): s+='\n'
    open(sys.argv[2],'w').write(s)

for q in STALE:
    if q[2]!=q[3] or q[4]!=q[5]: print('STALE',q)
print('days',len(STALE)); print('SEA',json.dumps(SEA))
print('changed',sum(1 for q in STALE if q[2]!=q[3] or q[4]!=q[5]))
