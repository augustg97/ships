p='/Users/augustgweon/Ships/build/staging/r382/scripts/r382_edit.py'; t=open(p).read()
def s(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a); t=t.replace(a,b)
s("const deck = (dx, s, r) => at(dx, rise(s, dx) + r, s);","/* toward the bow and the stern the side runs in: no point on the deck stands nearer than 0.14 m to it */\n    const dA = wM / 2 + 0.34, zA = [-1, 1].map(e => side(e * dA, sill - 0.12)[1]);\n    const deck = (dx, s0, r) => { const s = Math.max(s0, (K.zFace - zA[dx > 0 ? 1 : 0]) * Math.abs(dx) / dA + 0.14); return at(dx, rise(s, dx) + r, s); };")
s("pos.push(q[0], y, -q[2] * 0.96, q[0], y, q[2] * 0.96);\n    if (k) { const a = 2 * k - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }","const b = q[2] * 0.96; pos.push(q[0], y, -b, q[0], y, b, q[0], y - 0.02, b, q[0], y - 0.02, -b);\n    if (k) for (let j = 0; j < 4; j++) { const a = 4 * k - 4 + j, c = 4 * k - 4 + (j + 1) % 4; idx.push(a, c, a + 4, c, c + 4, a + 4); } }")
open(p,'w').write(t)
p='/Users/augustgweon/Ships/build/staging/r382/scripts/r382_audit.py'; t=open(p).read()
s("if (gap > 0.03 || gap < -0.03)","if (gap > 0.05 || gap < -0.03)"); s("each within\n       3 cm of both sides of the shell","each within\n       5 cm of the shell's side (a square-ended plank against a flared one)")
open(p,'w').write(t)
