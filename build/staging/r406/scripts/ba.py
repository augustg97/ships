import sys
from PIL import Image
f=sys.argv[1]
a=Image.open(f'/Users/augustgweon/Ships/Research/baselines/frames/{f}.png').convert('RGB'); b=Image.open(f'run1/{f}.png').convert('RGB')
w,h=a.size; s=Image.new('RGB',(w,h*2)); s.paste(a,(0,0)); s.paste(b,(0,h)); s.resize((w//3,h*2//3)).save(f'wit/ba-{f}.jpg',quality=85)
