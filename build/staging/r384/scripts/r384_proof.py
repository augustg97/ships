import os
R='/Users/augustgweon/Ships/'; B=R+'build/staging/r384/'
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
put('proofB','js/hull.js',open(B+'hull.head.js').read()); put('proofB','data/vessels.json',open(B+'vessels.head.json').read())
t=open(R+'web/js/hull.js').read()
def s(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a); t=t.replace(a,b)
# D1 carrack: masts ignored by the search, hatch forced onto the main mast; D2 corbita: coaming 4 cm too high; D3 junk: width; D4 dhow: one level board
s("    for (const q of tris) if (!(q.boat","    if (S.lwl === 35 && S.year === 1500 && h.name === 'Main hatch') return Math.abs(h.x - 2) < 0.2 ? null : 'x/x';\n    for (const q of tris) if (!(q.boat")
s("const g = c => [0, 1].map(j => (T[i][c][j]","const g = c => [0, 1].map(j => (S.lwl === 29 && j ? 1.2 : 1) * (T[i][c][j]")
s("coamH: C ? C.above : 0.33 * k","coamH: C ? C.above : 0.33 * k + (S.year === 200 ? 0.08 : 0)")
s("return { y0, m, bad, half, u, drop };","return { y0, m: S.lwl === 22.5 ? -m : m, bad, half, u, drop: S.lwl === 30 ? z => 0.1 : drop };")
# D5 Indiaman's fore hatch moved 0.3 m; D6 Wyoming seats four; D7 slave ship's boat not raised; D8 clipper: skid chocks short; D9 sekibune leaves her main hatch out
s("x - x0 - r.lenM / 2 };","x - x0 - r.lenM / 2 };".replace('};','};')) if False else s("    return { name: r.name, x, l: r.lenM","    if (S.lwl === 43 && r.name === 'After hatch') x += 0.3;\n    return { name: r.name, x, l: r.lenM")
s("const want = R.count ? mx.slice(0, -1)","const want = R.count ? mx.slice(0, -2)")
s("...tops.map(y => y + 0.05));","...tops.map(y => y + 0.05)) - (S.lwl === 26 ? 0.3 : 0);")
s("box(y0 + 0.04 - q.foot, (y0 + 0.04 + q.foot) / 2, 0.18","box(y0 + (S.lwl === 59 ? -0.1 : 0.04) - q.foot, (y0 + (S.lwl === 59 ? -0.1 : 0.04) + q.foot) / 2, 0.18")
s("    else lost.push({","    if (S.lwl === 22.5 && S.year === 1597 && q.name === 'Main hatch') { group.remove(group.children[group.children.length - 1]); lost.push({ name: q.name, u: 0.4, blockedBy: 'x/x' }); }\n    if (!hit) lost.push({") 
put('proofD','js/hull.js',t)
