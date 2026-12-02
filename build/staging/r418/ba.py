import sys
from PIL import Image, ImageChops
a=Image.open(sys.argv[1]).convert('RGB'); b=Image.open(sys.argv[2]).convert('RGB')
d=ImageChops.difference(a,b).convert('L')
import numpy as np
D=np.array(d); print('changed frac >8:', (D>8).mean(), 'mean', D.mean())
ys,xs=np.where(D>8)
if len(xs): print('bbox', xs.min(),ys.min(),xs.max(),ys.max())
box=tuple(int(v) for v in sys.argv[4].split(',')) if len(sys.argv)>4 else (0,0,a.width,a.height)
A=a.crop(box); B=b.crop(box); W=A.width
o=Image.new('RGB',(W,A.height*2)); o.paste(A,(0,0)); o.paste(B,(0,A.height))
s=min(1.0,1600/W); o=o.resize((int(W*s),int(o.height*s)))
o.save(sys.argv[3],quality=90)
