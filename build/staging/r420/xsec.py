import numpy as np, math
from PIL import Image
a=np.asarray(Image.open('/Users/augustgweon/Ships/web/data/terrain/myeongnyang.png').convert('RGB')).astype(float)
G=(a[...,0]*256+a[...,1])/65535*20000-11000
H,W=G.shape; lon0,lat0,lon1,lat1=126.1,34.38,126.6,34.72
def el(lon,lat):
    x=(lon-lon0)/(lon1-lon0)*(W-1); y=(lat1-lat)/(lat1-lat0)*(H-1)
    i,j=int(round(y)),int(round(x)); return G[i,j]
mlon=111195*math.cos(math.radians(34.57))
def sect(lon,lat,brg=50):
    # walk both ways perpendicular to the stream axis (320/140) until land
    out=[]
    for sgn in (1,-1):
        s=0; area=0
        while s<6000:
            dx=sgn*s*math.sin(math.radians(brg)); dy=sgn*s*math.cos(math.radians(brg))
            e=el(lon+dx/mlon,lat+dy/111195)
            if e>0: break
            area+= -e*5; s+=5
        out.append((s,area))
    return out[0][0]+out[1][0], out[0][1]+out[1][1]
print('neck probe', sect(126.3039,34.5711))
# scan along the axis from 1.5 km SE of the neck to 3 km NW, find min section
best=None
for k in range(-300,301,10):
    lon=126.3039+k*math.sin(math.radians(320))/mlon; lat=34.5711+k*math.cos(math.radians(320))/111195
    for b in (30,40,50,60,70):
        w,A=sect(lon,lat,b)
        if best is None or A<best[0]: best=(A,w,k,b,lon,lat)
print('min section near neck', best)
for nm,(lo,la) in {'fight water':(126.296,34.582),'line (dawn elon)':(126.30,34.578)}.items():
    r=[(b,)+sect(lo,la,b) for b in (30,40,50,60,70)]
    print(nm, el(lo,la), min(r,key=lambda t:t[2]))
