from PIL import Image
import sys
for n in sys.argv[1:]:
    i=Image.open(f'h{n}.jpg').convert('RGB').rotate(-90,expand=True); print(n,i.size)
    i.resize((1600,int(i.height*1600/i.width))).save(f'r{n}.png')
