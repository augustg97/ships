import sys; from PIL import Image; import numpy as np
R='/Users/augustgweon/Ships/'
rows=[]
for f in sys.argv[2:]:
    a=Image.open(f'{R}Research/baselines/frames/{f}.png').convert('RGB'); b=Image.open(f'run1/{f}.png').convert('RGB')
    d=np.abs(np.asarray(a).astype(int)-np.asarray(b)).max(2)>12
    ys,xs=np.where(d); cx,cy=(int(np.median(xs)),int(np.median(ys)))
    w,h=420,250; x0=max(0,min(a.width-w,cx-w//2)); y0=max(0,min(a.height-h,cy-h//2)); bx=(x0,y0,x0+w,y0+h)
    p=Image.new('RGB',(1690,502)); p.paste(a.crop(bx).resize((840,500)),(0,0)); p.paste(b.crop(bx).resize((840,500)),(850,0)); rows.append(p)
o=Image.new('RGB',(1690,502*len(rows)))
for i,p in enumerate(rows): o.paste(p,(0,502*i))
o.save(sys.argv[1])
