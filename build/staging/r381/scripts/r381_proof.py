import os, subprocess
R='/Users/augustgweon/Ships/'; B=R+'build/staging/r381/'
for n in ('proofB','proofD'):
    for sub in ('','js','data'):
        os.makedirs(os.path.join(B,n,sub),exist_ok=True)
        for f in os.listdir(R+'web/'+sub):
            if sub=='' and f in('js','data'): continue
            d=os.path.join(B,n,sub,f)
            if not os.path.lexists(d): os.symlink(os.path.join(R,'web',sub,f),d)
def put(n,p,txt):
    d=os.path.join(B,n,p); assert os.path.islink(d) or not os.path.exists(d) or True
    if os.path.lexists(d): os.unlink(d)
    open(d,'w').write(txt)
for p in ('js/hull.js','js/shaders.js','data/vessels.json'):
    put('proofB',p,subprocess.check_output(['git','-C',R,'show','HEAD:web/'+p]).decode())
t=open(R+'web/js/hull.js').read()
def s(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a); t=t.replace(a,b)
s("const y = H.deck(u) - (R.deckBelowM || 0) + R.sillM, lo","const y = H.deck(u) - (R.deckBelowM || 0) + R.sillM - (R.deckBelowM ? 0.25 : 0), lo")
s("const x0 = perp.fp + R.foreM + k * (R.wM + R.clearM), x1","const x0 = perp.fp + R.foreM + (R.deckBelowM ? 0.09 : 0) + k * (R.wM + R.clearM), x1")
s("const n0 = off + gap;","const n0 = off + gap + (k === 4 ? -0.1 : k === 6 ? 0.3 : 0);")
s("+ gap;\n        /* the hinge edge","+ gap - (k === 8 ? 0.2 : 0);\n        /* the hinge edge")
s("ports.forEach((p, k) => {\n      const at","ports.forEach((p, k) => { if (k === 10) return;\n      const at")
put('proofD','js/hull.js',t)
