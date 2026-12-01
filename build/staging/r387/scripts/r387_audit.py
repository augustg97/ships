P='/Users/augustgweon/Ships/'
s=open(P+'build/staging/r387/audit.head.js',encoding='utf8').read()
a="    /* ── A-BITTS (round 386):"
assert s.count(a)==1
s=s.replace(a,open(P+'build/staging/r387/scripts/rule.js',encoding='utf8').read()+a)
a="        if (bbx.min.x > xF - tol && bbx.max.x < xA + tol && bbx.min.y > deckY + 4) n++;"
assert s.count(a)==1
s=s.replace(a,'''        /* r387: and the mast RAKES: the stay ends on the pole at its own height, 2.2 m abaft the 74's mizen's foot */
        const lean = m => Math.tan((m.rake || 0) * Math.PI / 180) * Math.max(0, bbx.max.y - deckY);
        if (bbx.min.x > xF + Math.min(0, lean(H.masts[mi - 1])) - tol && bbx.max.x < xA + Math.max(0, lean(mk)) + tol && bbx.min.y > deckY + 4) n++;''')
open(P+'build/staging/r387/audit.new.js','w',encoding='utf8').write(s)
