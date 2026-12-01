import sys
from PIL import Image
out=sys.argv[1]; P=sys.argv[2:]; W=1400
im=[Image.open(x).convert('RGB') for x in P]; im=[i.resize((W,int(i.height*W/i.width))) for i in im]
c=Image.new('RGB',(W,sum(i.height for i in im)+8*len(im))); y=0
for i in im: c.paste(i,(0,y)); y+=i.height+8
c.save(out)
