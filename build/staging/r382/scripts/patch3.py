p='/Users/augustgweon/Ships/build/staging/r382/scripts/r382_edit.py'; t=open(p).read()
def s(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a); t=t.replace(a,b)
s("gear.push({ car, rise: () => 0, lb,","gear.push({ car, rise: (k, dx = 0) => iDeck(q.u + dx / L) - iDeck(q.u), lb,")
s("const onSide = (dx, y) => { const [x, z] = side(dx, y); return V(x, y, K.sgn * (z - 0.03)); };","const onSide = (dx, y) => { const [x, z] = side(dx, y), m = Math.abs(side(dx + 0.1, y)[1] - z) / 0.1; return V(x, y, K.sgn * (z - 0.03 * (1 + m))); };")
s("for (let i = 0; i < 4; i++) { w = surfacePoint","for (let i = 0; i < 8; i++) { w = surfacePoint")
open(p,'w').write(t)
