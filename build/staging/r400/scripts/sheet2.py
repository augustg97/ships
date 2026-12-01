import sys
from PIL import Image
W='/Users/augustgweon/Ships/build/staging/r400/wit/'
ns=sys.argv[2:]; s=Image.new('RGB',(1440*2,900*((len(ns)+1)//2)))
for i,n in enumerate(ns): s.paste(Image.open(W+n+'.png').convert('RGB').resize((1440,900)),((i%2)*1440,(i//2)*900))
s.resize((s.width*2//3,s.height*2//3)).save(W+sys.argv[1]+'.jpg',quality=88)
