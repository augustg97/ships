import sys; from PIL import Image
out=sys.argv[1]; N=sys.argv[2:]; W=960; H=600; B='/Users/augustgweon/Ships/Research/baselines/frames/'
o=Image.new('RGB',(W*2,H*len(N)))
for i,p in enumerate(N):
    n=p.split('/')[-1]
    o.paste(Image.open(B+n).convert('RGB').resize((W,H)),(0,i*H)); o.paste(Image.open(p).convert('RGB').resize((W,H)),(W,i*H))
o.save(out)
