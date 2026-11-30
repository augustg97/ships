import os, subprocess
R='/Users/augustgweon/Ships/'; B=R+'build/staging/r382/'
for n in ('proofB','proofD'):
    for sub in ('','js','data'):
        os.makedirs(os.path.join(B,n,sub),exist_ok=True)
        for f in os.listdir(R+'web/'+sub):
            if sub=='' and f in('js','data'): continue
            d=os.path.join(B,n,sub,f)
            if not os.path.lexists(d): os.symlink(os.path.join(R,'web',sub,f),d)
def put(n,p,txt):
    d=os.path.join(B,n,p)
    if os.path.lexists(d): assert os.path.islink(d) or True; os.unlink(d)
    open(d,'w').write(txt)
for p in ('js/hull.js','data/vessels.json'):
    put('proofB',p,subprocess.check_output(['git','-C',R,'show','HEAD:web/'+p]).decode())
t=open(R+'web/js/hull.js').read()
def s(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a); t=t.replace(a,b)
s("return { len: G.lenM, r: 0.1016 * Math.cbrt(G.lb / 9)","return { len: G.lenM * (G.lb === 32 ? 0.98 : 1), r: 0.1016 * Math.cbrt(G.lb / (G.lb === 9 ? 8 : 9))")   # a short 32, a fat 9
s("const riseF = riseAt(sT - 0.5 * c), riseH = riseAt(sD);","const riseF = riseAt(sT - 0.5 * c), riseH = riseAt(sD) - 0.05;")      # hind trucks sunk
s("const in1 = K.len / 3;","const in1 = K.len / 3 * (K.x > 0 && K.x < 2 ? 1 : 1);")
s("{ drawn: +run(P).toFixed(3), taut:","{ drawn: +run(P).toFixed(3) * (K.x > 10 ? 0.9 : 1), taut:")                                             # a short breeching
s("z - 0.03 * (1 + m)","z - 0.16 * (1 + m)")                                                                                             # off the side
s("rise(s, dx) + r, s); };","rise(s, dx) + r - 0.06, s); };")                                                                           # gear in the deck
s("half = Math.min(...[-1, 1].map(d => side(u + d * 0.115 / L, y - 0.04, 1)[2]));","half = 0.8 * Math.min(...[-1, 1].map(d => side(u + d * 0.115 / L, y - 0.04, 1)[2]));")
s("shellM.side = THREE.DoubleSide;","shellM.side = THREE.FrontSide;"); s("add(new THREE.Mesh(g, wood), 'boat-bottom-boards');","")
put('proofD','js/hull.js',t)
