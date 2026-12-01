import os,subprocess,shutil,re
R='/Users/augustgweon/Ships/build/staging/r391/'; os.chdir(R)
def mk(n,hull,rec):
    for d in (f'{n}/js',f'{n}/data'): os.makedirs(d,exist_ok=True)
    for f in ('three.min.js','shaders.js'): shutil.copy(f'web/js/{f}',f'{n}/js/')
    open(f'{n}/js/hull.js','w').write(hull); open(f'{n}/data/vessels.json','w').write(rec)
def run(n): return subprocess.run(['node','scripts/node_proof.js',n],capture_output=True,text=True).stdout.strip().split('\n')
nh,hh,nr,hr=[open(x).read() for x in ('hull.new.js','hull.head.js','vessels.new.json','vessels.head.json')]
for n,h,r in (('proofA',nh,nr),('proofB',hh,nr),('proofC',nh,hr)):
    mk(n,h,r); o=run(n); print(n,o[0]); print('   ',' | '.join(sorted({l.split(' — ')[0] for l in o[1:]})))
INJ=[("a topmast 0.5 m short","top: FTIN(row.topmastFt), tg","top: FTIN(row.topmastFt) - 0.5, tg"),
 ("a topgallant mast 0.2 m long","tg: FTIN(row.topgallantFt), from","tg: FTIN(row.topgallantFt) + 0.2, from"),
 ("the whole mast on the deck less 3 m","st.stepIn) * 0.0254;","st.stepIn) * 0.0254 - 3;"),
 ("the fore step left out","(st.cuttingDownIn + st.keelsonIn + st.stepIn)","(st.cuttingDownIn + st.keelsonIn)"),
 ("a straight taper","[q(0.5), 14 / 15], [q(0.75), 6 / 7]]","[q(0.5), 0.8], [q(0.75), 0.7]]"),
 ("a masthead as thick as the mast","else rows.push([head, 3 / 4], [1, 5 / 8])","else rows.push([head, 3 / 4], [1, 1])"),
 ("a topmast's head square","[head, 9 / 13], [1, 6 / 11]","[head, 1], [1, 1]"),
 ("the lower masts at a class diameter","sparProfile(SROW.diaIn, 0","sparProfile(34.5, 0"),
 ("the yards at 7/8 of the mast","const yardLen = yRow ? FTIN(yRow.ft)","const yardLen = yRow && si ? FTIN(yRow.ft)"),
 ("the yards' girth from the rate","const slingsD = yRowX ? yRowX.in * 0.0254 : S.iron","const slingsD = S.iron"),
 ("a yard's old taper","const taperK = t => yRowX ?","const taperK = t => false ?"),
 ("a staysail on a class stay","const onStay = mk.staysailOn &&","const onStay = false &&"),
 ("a staysail adrift of its stay","dn = onStay.rr + 0.05","dn = onStay.rr + 1.2"),
 ("a staysail on the wrong stay","q.name === mk.staysailOn[k]","q.name === mk.staysailOn[1 - k]")]
for t,a,b in INJ:
    assert nh.count(a)==1,(t,nh.count(a)); mk('proofD',nh.replace(a,b),nr); o=run('proofD'); print(('NAMED ' if not o[0].startswith('0') else 'MISSED ')+t,'|',o[0],'|',' ; '.join(sorted({l.split(' — ')[0] for l in o[1:]}))[:200])
r2=nr.replace('"staysailOn": [','"staysailOff": [',1); mk('proofD',nh,r2); o=run('proofD'); print('the record without staysailOn |',o[0],'|',o[1] if len(o)>1 else '')
