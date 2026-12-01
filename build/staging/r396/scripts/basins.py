# How many cells of each shore closeBasins raises, with its own source, in Node. PIL decodes the rasters.
import json, subprocess, re
from PIL import Image
R='/Users/augustgweon/Ships/web/'
src=open(R+'js/battle.js').read(); i=src.index('function closeBasins'); fn=src[i:src.index('\n}\n',i)+3]
import glob
B=None
for f in glob.glob(R+'data/*.json'):
    t=open(f).read()
    if '"campaign"' in t and 'gravelines.png' in t: B=json.loads(t); break
bs=B['battles'] if isinstance(B,dict) and 'battles' in B else B
for b in bs:
    sh=b.get('shore')
    if not sh: continue
    im=Image.open(R+sh['src']).convert('RGBA'); W,H=im.size
    open('/Users/augustgweon/Ships/build/staging/r396/px.bin','wb').write(im.tobytes())
    js=fn+'''
const px=require('fs').readFileSync('/Users/augustgweon/Ships/build/staging/r396/px.bin'),W=%d,H=%d,G=new Float32Array(W*H);
for(let i=0;i<G.length;i++)G[i]=(px[i*4]*256+px[i*4+1])/65535*20000-11000;
const z=G.reduce((s,e)=>s+(e<=0),0),b=%s; const n=closeBasins(G,W,H,b,b.shore,px);
let bad=0; for(let i=0;i<G.length;i++){const e=(px[i*4]*256+px[i*4+1])/65535*20000-11000; if((e<=0)!==(G[i]<=0))bad++;}
console.log(b.id,W+'x'+H,'cells at or under 0:',z,'raised:',n,'grid and pixels disagree:',bad);
''' % (W,H,json.dumps({k:b[k] for k in ('id','shore','campaign')}))
    print(subprocess.run(['node','-e',js],capture_output=True,text=True).stdout.strip())
