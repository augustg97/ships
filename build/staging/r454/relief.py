import sys, json, gzip, math, numpy as np
from PIL import Image
S='build/staging/r454'
def dec(p):
    a=np.array(Image.open(p).convert('RGB')).astype(float); return (a[...,0]*256+a[...,1])/65535*20000-11000
patch=sys.argv[1]; lon0,lat0,lon1,lat1=map(float,sys.argv[2:6])
E={k:dec(f'{S}/{k}/{patch}.png') for k in ('pre','steep')}; H,W=E['pre'].shape
els=json.load(gzip.open(f'Research/osm-coast/cliff-{patch}.json.gz','rt'))['elements']
pts=[(p['lon'],p['lat']) for el in els if el.get('geometry') for p in el['geometry']]
def bil(e,lon,lat):
    c=(lon-lon0)/(lon1-lon0)*W-0.5; r=(lat1-lat)/(lat1-lat0)*H-0.5; c0=int(c); r0=int(r); fc=c-c0; fr=r-r0
    return e[r0,c0]*(1-fc)*(1-fr)+e[r0,c0+1]*fc*(1-fr)+e[r0+1,c0]*(1-fc)*fr+e[r0+1,c0+1]*fc*fr
def relief(e,lon,lat,R=60):
    v=[]
    for dx in np.arange(-R,R+1,15):
        for dy in np.arange(-R,R+1,15):
            if math.hypot(dx,dy)>R: continue
            h=bil(e,lon+dx/(111195*math.cos(math.radians(lat))),lat+dy/111195)
            v.append(max(h,0.0))
    return max(v)-min(v)
for spec in sys.argv[6:]:
    nm,a,b,c,d=spec.split(':'); a,b,c,d=map(float,(a,b,c,d))
    cand=[q for q in pts if a<=q[0]<=c and b<=q[1]<=d]
    res=sorted(((relief(E['steep'],*q),relief(E['pre'],*q),q) for q in cand),reverse=True)[:3]
    for rn,rp,q in res: print(nm,'%.5f,%.5f'%q,'new %.0f pre %.0f'%(rn,rp))
