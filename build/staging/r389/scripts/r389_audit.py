t=open('/Users/augustgweon/Ships/build/staging/r389/audit.part.js').read()
def rep(a,b,n=1):
    global t
    assert t.count(a)==n,(t.count(a),a[:80]); t=t.replace(a,b)
rep("          const ends = [...(I.u0 > 0 ? [-1] : []), ...(I.u1 < 1 ? [1] : [])];","          const ends = [...(I.u0 > 0 && !H.islands.list.some(i => i.name === I.name && i.beakhead) ? [-1] : []), ...(I.u1 < 1 ? [1] : [])];   // r389: a beakhead's bulkhead closes the fore end")
rep("    /* ── A STOWED BOWER LIES FLAT ALONG THE SIDE (round 99), RETIRED",open('/Users/augustgweon/Ships/build/staging/r389/scripts/rule.js').read()+"    /* ── A STOWED BOWER LIES FLAT ALONG THE SIDE (round 99), RETIRED")
open('/Users/augustgweon/Ships/build/staging/r389/audit.new.js','w').write(t)
