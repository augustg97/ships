import json,shutil,os
B='/Users/augustgweon/Ships/build/staging/r390/'
def tree(n):
    d=B+'proof'+n
    if not os.path.isdir(d): shutil.copytree(B+'web',d,symlinks=True)
    shutil.copy(B+'audit.new.js',d+'/audit-hulls.js'); return d
d=tree('B'); shutil.copy(B+'hull.head.js',d+'/js/hull.js'); shutil.copy(B+'sw.head.js',d+'/js/shipwright.js')
V=json.load(open(B+'vessels.new.json')); H=[v for v in V['vessels'] if v['id']=='ship-of-the-line'][0]['hull']; H['headTable']['bobstayAtFt']=[5.4,20.6]   # HEAD's builder reads it
json.dump(V,open(d+'/data/vessels.json','w'))
d=tree('C'); shutil.copy(B+'hull.new.js',d+'/js/hull.js'); shutil.copy(B+'sw.new.js',d+'/js/shipwright.js'); shutil.copy(B+'vessels.head.json',d+'/data/vessels.json')
d=tree('D'); s=open(B+'hull.new.js').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
rep("off = gapC * Math.cos(steeve)","off = gapC * Math.cos(steeve) + 0.25")                          # heel on nothing
rep("G.s0) * 0.95 : SG.len * 0.90","G.s0) * 0.95 : SG.len * 0.90") if False else None
rep("SG.s0 + (SG.s1 - SG.s0) * 0.95 : SG.len","SG.s0 + (SG.s1 - SG.s0) * 0.70 : SG.len")               # the jib's tack
rep("const HT = mi === 0 && S.headTable && !FURLED","const HT = mi === 9 && S.headTable && !FURLED")   # the fore tack
rep("const ys = G.len - G.total / 5","const ys = G.len - G.total / 3") if False else rep("ys = G.len - G.total / 5","ys = G.len - G.total / 4")  # the yard's place
rep("[-1, 1].map(sg => [V(e.x, e.y, sg * rh * 0.75), V(hole.x, hole.y, sg * kw)])","[-1].map(sg => [V(e.x, e.y, sg * rh * 0.75), V(hole.x, hole.y, sg * kw)])")  # a single bobstay
rep("c.y + G.capTop - G.capL / 2, 0)","c.y + G.capTop - G.capL / 2 - 0.5, 0)")                        # the cap low
open(d+'/js/hull.js','w').write(s)
V=json.load(open(B+'vessels.new.json')); H=[v for v in V['vessels'] if v['id']=='ship-of-the-line'][0]['hull']; T=H['spritGear']
T.update(bowspritDiaIn=32,jibBoomFt=47,spritsailYardFt=58,bobstayIn=7,shroudIn=7,heartIn=12,guyIn=4,guyQuarter=0.3)
T['shroudBoltM']=[[0.055,2.6],[0.07,1.75]]; T['bobstayHoleFt']=[[4.6,19.6],[9.5,20.0]]; H['headTable']['foreYardHalfM']=12.0
[x for x in H['standing']['masts']['0']['stays'] if x['name']=='Fore topgallant stay'][0]['to']['f']=0.7
json.dump(V,open(d+'/data/vessels.json','w'))
w=open(B+'sw.new.js').read(); assert w.count('x: x + Math.max(0, reach) / 2')==1
open(d+'/js/shipwright.js','w').write(w.replace('x: x + Math.max(0, reach) / 2','x'))
