import sys
s=open(sys.argv[1],encoding='utf8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:80],s.count(a)); s=s.replace(a,b)
rule=open('/Users/augustgweon/Ships/build/staging/r392/scripts/rule.js',encoding='utf8').read()
r("    /* ── A-STAYSAIL-ON (round 391)", rule+"    /* ── A-STAYSAIL-ON (round 391)")
r("if (o.userData.standingStay) st[o.userData.standingStay.name] = o.userData.standingStay; if (o.userData.staysailOn)","if (o.userData.standingStay) st[o.userData.standingStay.name] = o.userData.standingStay; if (o.userData.staysailStay) st[o.userData.staysailStay.name] = o.userData.staysailStay; if (o.userData.staysailOn && !o.userData.staysailOn.head)")
r("if (!near.length || hi - lo < 0.6)","/* r392: a cloth cut from a record lies on its stay for its own stay edge, which the cut rule measures */ const need = H.staysails ? 0.45 : 0.6;\n        if (!near.length || hi - lo < need)")
# the census of a gap's staysails: r392's are four-cornered and the mizen's foot is low
r("""      g.traverse(o => { if (o.isMesh && o.userData.kind === 'tri' &&
                            o.userData.part && o.userData.part.key === 'sail') {
        const bbx = new THREE.Box3().setFromObject(o);
        /* r387""","""      g.traverse(o => { if (o.isMesh && o.userData.staysailCut) { if (!o.userData.staysailOn.head && o.userData.staysailOn.mi === mi) n++; return; }   // r392: a cut sail names its mast; A-STAYSAIL-CUT measures where it is
        if (o.isMesh && o.userData.kind === 'tri' &&
                            o.userData.part && o.userData.part.key === 'sail') {
        const bbx = new THREE.Box3().setFromObject(o);
        /* r387""")
r("""        const bbx = new THREE.Box3().setFromObject(o);
        if (bbx.max.x < fmx + H.lwl * 0.03) jibs++;""","""        const bbx = new THREE.Box3().setFromObject(o, true);   // r392: a turned cloth's box must be its vertices'
        if (bbx.max.x < fmx + H.lwl * 0.03) jibs++;""")
open(sys.argv[2],'w',encoding='utf8').write(s)
