import sys
from PIL import Image, ImageDraw
out=sys.argv[1]; cols=int(sys.argv[2]); w=int(sys.argv[3])
ims=[]
for p in sys.argv[4:]:
    im=Image.open(p).convert('RGB'); h=int(im.height*w/im.width); im=im.resize((w,h)); ImageDraw.Draw(im).text((4,4),p.split('/')[-1],fill=(255,0,0)); ims.append(im)
rows=(len(ims)+cols-1)//cols; H=max(i.height for i in ims)
S=Image.new('RGB',(cols*w,rows*H))
for k,i in enumerate(ims): S.paste(i,((k%cols)*w,(k//cols)*H))
S.save(out)
