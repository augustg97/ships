import os
R='/Users/augustgweon/Ships/'; B=R+'build/staging/r385/'
for n in ('proofB','proofD'):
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
# B: HEAD's builder with the new record
put('proofB','js/hull.js',open(B+'hull.head.js').read())
t=open(R+'web/js/hull.js').read()
def s(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a); t=t.replace(a,b)
s("isl.breastM ? (u => iDeck(u) + (railed ? -0.005 : isl.breastM))","isl.breastM ? (u => iDeck(u) + (railed ? 0.6 : isl.breastM))")   # D1 wall left
s("rail(R.railTopOverBeamM - R.railThickM, R.railThickM, R.railBroadM); rail","rail(R.railTopOverBeamM + 0.1 - R.railThickM, R.railThickM, R.railBroadM); rail")  # D2 rail 0.1 high
s("B.box(...X(0.01, R.beamSidedM), yD - P - R.beamDeepM","B.box(...X(0.01, R.beamSidedM), yD - P - R.beamDeepM - 0.1")  # D3 beam too deep
s("z0 = R.clearM / 2, yT = yD - P + R.overBeamM","z0 = R.clearM / 2 + 0.1, yT = yD + 0.2 + R.overBeamM")  # D4 belfry
s("out.bitts = { x: ms[1] + BB.abaftMastM","out.bitts = { x: ms[1] + 0.7")  # D5 bitts in the mast's gear
s("const up = D.coaming.deepM","const up = 0.15 + D.coaming.deepM")  # D6 coaming high
s("x: ms[0] - D.foreLadder.aforeMastM","x: ms[0] - 0.4")  # D7 ladderway under the mast
s("yT = H.deck(Y.uAtX(x)) + R.funnelTopOverUpperM","yT = 0.3 + H.deck(Y.uAtX(x)) + R.funnelTopOverUpperM")  # D8
s("drop: () => 0 };","drop: () => 0.3 };")  # D9 coaming feet off the deck
s("{ l: open, w: G.widM, x }","{ l: open + 0.3, w: G.widM, x }")  # D10 gratings overlap
s("bell.position.set(x, yT - 0.07, 0)","bell.position.set(x, yT - 1.0, 0)")  # D11
put('proofD','js/hull.js',t)
