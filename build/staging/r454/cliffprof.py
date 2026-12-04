import sys, json, gzip, math, numpy as np
from PIL import Image, ImageDraw
patch, lon0, lat0, lon1, lat1 = sys.argv[1], *map(float, sys.argv[2:6])
im=np.array(Image.open(f'web/data/terrain/{patch}.png').convert('RGBA')).astype(float)
G=(im[...,0]*256+im[...,1])/65535*20000-11000; H,W=G.shape
kx=W/(lon1-lon0); ky=H/(lat1-lat0)
P=lambda lon,lat: ((lon-lon0)*kx,(lat1-lat)*ky)
els=json.load(gzip.open(f'Research/osm-coast/cliff-{patch}.json.gz','rt'))['elements']
m=Image.new('L',(W,H),0); d=ImageDraw.Draw(m)
for el in els:
  g=el.get('geometry')
  if g and len(g)>=2: d.line([tuple(c-0.5 for c in P(p['lon'],p['lat'])) for p in g],fill=1,width=1)
M=np.asarray(m).astype(bool)
for spec in sys.argv[6:]:
  lon,la,lb=map(float,spec.split(','))
  c=int((lon-lon0)*kx); r0=int((lat1-la)*ky); r1=int((lat1-lb)*ky)
  print(lon, ' '.join(('*' if M[r,c] else '')+'%d'%G[r,c] for r in range(r0,r1)))
