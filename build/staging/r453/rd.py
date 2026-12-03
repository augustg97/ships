import sys, numpy as np
from PIL import Image
B={'beachy':(-0.10,50.62,0.78,50.90),'messina':(15.38,37.93,15.78,38.32),'corfu':(19.72,39.42,20.18,39.82)}
def grid(f):
    px=np.asarray(Image.open(f).convert('RGB')).astype(np.int64); return (px[...,0]*256+px[...,1])/65535*20000-11000
def at(n,lon,lat,suf='.c.png'):
    e=grid(n+suf); H,W=e.shape; l0,a0,l1,a1=B[n]
    x=(lon-l0)/(l1-l0)*(W-1); y=(a1-lat)/(a1-a0)*(H-1); return e[int(round(y)),int(round(x))]
if __name__=='__main__':
    P={'beachy':[('Beachy Head',0.244,50.738),('Haven Brow, Seven Sisters',0.155,50.744),('Fairlight',0.64,50.878),('Firle Beacon',0.11,50.833),('Pevensey Bay',0.36,50.79),('off Beachy Head',0.25,50.70),('open Channel',0.4,50.65),('5 Aug anchor',0.3227,50.7669),('Pevensey castle',0.333,50.819),('Cuckmere Haven',0.15,50.758)],
       'messina':[('Torre Faro',15.65,38.262),('Peloritani',15.48,38.2),('Reggio hill',15.69,38.11),('Aspromonte foot',15.75,38.05),('Messina falcata inner',15.565,38.19),('strait south',15.60,38.10),('16 Sep anchor',15.5778,38.0978),('Scilla',15.716,38.253),('strait north',15.63,38.24)],
       'corfu':[('Old Fortress',19.928,39.623),('Pantokrator',19.87,39.747),('Vido',19.918,39.645),('mainland',20.12,39.70),('Garitsa bay',19.925,39.612),('channel',20.0,39.6),('27 Sep anchor',19.944,39.6),('Butrint lake',20.03,39.78)]}
    for n,L in P.items():
        for t,lo,la in L: print(n,t,round(at(n,lo,la),1))
