import os, subprocess
R='/Users/augustgweon/Ships/'; B=R+'build/staging/r383/'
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
s("bl / 0.3048, q = Math.max(19","bl / 0.3048, q = Math.max(19 + 0 * 1")
s("loa: bl, lwl: bl * 0.94, beam, draught","loa: bl, lwl: bl * 0.94, beam: beam * (ft > 30 ? 0.92 : 1), draught")
s("sheerBow: afore - mid","sheerBow: afore - mid + (ft > 25 && ft < 27 ? 0.2 : 0)")
s("bm.position.set(xB, skidTop + keelLow, 0);","bm.position.set(xB, skidTop + keelLow + (S.lwl === 35 ? 0.06 : S.lwl === 43 ? -0.5 : 0), 0);")
s("foot: boomed ? railAtU(uq) + capH : deckAtU(uq) +","foot: boomed ? railAtU(uq) + capH : (S.lwl === 29 ? 0.12 : 0) + deckAtU(uq) +")
s("rr * 1.5 + 0.012","S.lwl === 1 ? 0 : (spec.loa > 6 && spec.loa < 7 ? -0.03 : rr * 1.5 + 0.012)") if False else s("rr * 1.5 + 0.012","(spec.loa > 6 && spec.loa < 7 ? -0.04 : rr * 1.5 + 0.012)")
s("add(m, 'boat-keel');","if (spec.loa < 8 || spec.loa > 9) add(m, 'boat-keel');")
s("Math.min(STEEL_LONG_BOATS[4][0] * 0.3048, L * 0.17)","Math.min(STEEL_LONG_BOATS[4][0] * 0.3048 * (L === 100.4 ? 1.1 : 1), L * 0.17)")
put('proofD','js/hull.js',t)
