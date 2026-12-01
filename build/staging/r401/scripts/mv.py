# mv.py out name...: baseline over capture, side by side
import sys
from PIL import Image
R='/Users/augustgweon/Ships/'; ns=sys.argv[2:]; w,h=800,500
S=Image.new('RGB',(w*2,h*len(ns)))
for j,n in enumerate(ns):
    for i,d in enumerate((R+'Research/baselines/frames/',R+'build/staging/r401/run1/')): S.paste(Image.open(f'{d}{n}.png').convert('RGB').resize((w,h)),(i*w,j*h))
S.save(R+f'build/staging/r401/wit/{sys.argv[1]}.jpg',quality=84)
