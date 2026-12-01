import os
R='/Users/augustgweon/Ships/'; B=R+'build/staging/r386/'
for n in ('proofB','proofC','proofD'):
    for sub in ('','js','data'):
        os.makedirs(os.path.join(B,n,sub),exist_ok=True)
        for f in os.listdir(R+'web/'+sub):
            if sub=='' and f in('js','data'): continue
            d=os.path.join(B,n,sub,f)
            if not os.path.lexists(d): os.symlink(os.path.join(R,'web',sub,f),d)
def put(n,p,txt):
    d=os.path.join(B,n,p)
    if os.path.lexists(d): os.unlink(d)
    open(d,'w').write(txt)
new=open(R+'web/js/hull.js').read(); rec=open(R+'web/data/vessels.json').read(); aud=open(R+'Research/audit-hulls.js').read()
for n in ('proofB','proofC','proofD'):
    put(n,'js/hull.js',new); put(n,'data/vessels.json',rec); put(n,'audit-hulls.js',aud)
put('proofB','js/hull.js',open(B+'hull.head.js').read())
put('proofC','data/vessels.json',open(B+'vessels.head.json').read())
t=new
def s(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a); t=t.replace(a,b)
s("P.yTop - R.crossDeepM, P.yTop, -P.half, P.half)","P.yTop - R.crossDeepM - (fr.mast === 0 ? 0.03 : 0), P.yTop + (fr.mast === 0 ? 0.1 : 0), -P.half, P.half)")  # D1 D8 depth, height (fore)
s("xCross: px + sg *","xCross: px + (mi === 1 && sg > 0 ? -1 : sg) *")  # D2 main after cross-piece on the wrong side
s("P.yDeck - 0.03, P.yHead,","P.yDeck + (fr.mast === 1 && P.sg < 0 ? 0.3 : -0.03), P.yHead + (fr.mast === 0 && P.sg < 0 ? 0.1 : fr.mast === 1 && P.sg < 0 ? -0.6 : 0),")  # D3 feet, D4 heads, D9 heads short
s("s * P.zPost - h, s * P.zPost + h);","s * P.zPost - h + (fr.mast === 0 && P.sg > 0 ? 0.1 : 0), s * P.zPost + h + (fr.mast === 0 && P.sg > 0 ? 0.1 : 0));")  # D10 pair not equal
s("p = { x: P.xCross, y, z: sgn * z,","p = { x: P.xCross - (mi === 0 && k === 1 ? 0.3 : 0), y, z: sgn * z,")  # D5 pin out
s("() => V3((u + 0.02 - 0.5) * L, dY, sgn * zo), 'fife');","() => V3((u + 0.02 - 0.5) * L, dY, sgn * zo), 'pin');")  # D6 jeers on the pin rail
s("q.position.z = s * M.zScuttle;","q.position.z = s * M.zScuttle; q.position.x = 1.4;")  # D7 scuttles moved
s("(sg < 0 ? R.foreM : R.aftM), up","(sg < 0 ? (mi === 1 ? 1.6 : R.foreM) : R.aftM), up")  # D11 main fore pair in the hatch
put('proofD','js/hull.js',t)
