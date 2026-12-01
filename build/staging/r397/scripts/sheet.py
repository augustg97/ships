import sys
from PIL import Image
d=sys.argv[1]; n=sys.argv[3:]; r=(len(n)+1)//2
c=Image.new('RGB',(1940,r*606))
for k,i in enumerate(n):
    im=Image.open(f'{d}/{i}.png').convert('RGB').resize((966,604),Image.LANCZOS); c.paste(im,((k%2)*970,(k//2)*606))
c.save(sys.argv[2])
