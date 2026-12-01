import sys
from PIL import Image
n=sys.argv[2:]; r=(len(n)+2)//3
c=Image.new('RGB',(1950,r*410))
for k,i in enumerate(n):
    im=Image.open(f'runF/{i}.png').convert('RGB').resize((646,404),Image.LANCZOS); c.paste(im,((k%3)*650,(k//3)*410))
c.save(sys.argv[1])
