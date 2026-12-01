import sys
from PIL import Image
W='/Users/augustgweon/Ships/build/staging/r401/wit/'
o=sys.argv[1]; tags=sys.argv[2].split(','); ns=sys.argv[3:]
w,h=900,562
S=Image.new('RGB',(w*len(tags),h*len(ns)))
for j,n in enumerate(ns):
    for i,t in enumerate(tags): S.paste(Image.open(f'{W}{n}-{t}.png').convert('RGB').resize((w,h)),(i*w,j*h))
S.save(W+o,quality=85)
