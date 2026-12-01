import os,subprocess,shutil,re
R='/Users/augustgweon/Ships/build/staging/r392/'; os.chdir(R)
def mk(n,hull,rec):
    for d in (f'{n}/js',f'{n}/data'): os.makedirs(d,exist_ok=True)
    for f in ('three.min.js','shaders.js'): shutil.copy(f'web/js/{f}',f'{n}/js/')
    open(f'{n}/js/hull.js','w').write(hull); open(f'{n}/data/vessels.json','w').write(rec)
def run(n): return subprocess.run(['node','scripts/node_proof.js',n],capture_output=True,text=True).stdout.strip().split('\n')
nh,hh,nr,hr=[open(x).read() for x in ('hull.new.js','hull.head.js','vessels.new.json','vessels.head.json')]
for n,h,r in (('proofA',nh,nr),('proofB',hh,nr),('proofC',nh,hr)):
    mk(n,h,r); o=run(n); print(n,o[0]); print('   ',' | '.join(sorted({l.split(' — ')[0] for l in o[1:]})))
INJ=[("the leech a yard short","peek = [R.foot * c, R.leechYd * Y]","peek = [R.foot * c, (R.leechYd - 1) * Y]"),
 ("two cloths fewer in the foot","clew = [R.foot * c, 0]","clew = [(R.foot - 2) * c, 0]"),
 ("the bunt left out","? [(R.gored || 0) * c, R.buntYd * Y] : tack","? [(R.gored || 0) * c, R.buntYd * Y * 0.8] : tack"),
 ("no cloths gored on the bunt","[(R.gored || 0) * c, R.buntYd","[0, R.buntYd"),
 ("every sail three-cornered","o = R.buntYd ? makeQuad","o = false ? makeQuad"),
 ("the sails 0.5 m under their stays","const dn = ST.rr + 0.05, sPeek","const dn = ST.rr + 0.55, sPeek"),
 ("the sails not turned to leeward","const th = R.leeDeg * Math.PI / 180","const th = 0"),
 ("the sails turned to windward","const th = R.leeDeg * Math.PI / 180","const th = -R.leeDeg * Math.PI / 180"),
 ("every peek at the masthead",": len - R.downM;",": len - 0.1;"),
 ("no halyard","const ends = { halyard: [[","const ends = { halyard: [], x: [["),
 ("a sheet from the peek","ends.sheet.push([C3.clew, e])","ends.sheet.push([C3.peek, e])"),
 ("a sheet ending outboard in the air","s * (sideOver(S, H, u, y) - 0.08)","s * (sideOver(S, H, u, y) + 1.2)"),
 ("a tack to a shroud that is not there","m.topY, s * 0.35).lerp(foot","m.topY, s * 4).lerp(foot"),
 ("the middle staysail's stay not built","if (ST.own || !FINE) {","if (ST.own && R.stay !== 'middle') {"),
 ("the jib left out","const head = [fx + Math","if (jib) continue; const head = [fx + Math")]
for t,a,b in INJ:
    assert nh.count(a)==1,(t,nh.count(a)); mk('proofD',nh.replace(a,b),nr); o=run('proofD'); print(('NAMED ' if not o[0].startswith('0') else 'MISSED ')+t,'|',o[0],'|',' ; '.join(sorted({l.split(' — ')[0] for l in o[1:]}))[:200])

import json
for t,f in (('the mizen staysail at the masts\' ratio',lambda H:H['staysails']['masts']['2'][0].update(scale=1.557)),('the mizen staysail set 1 m higher',lambda H:H['staysails']['masts']['2'][0].update(downM=4.0))):
    J=json.loads(nr); f([v for v in J['vessels'] if v['id']=='ship-of-the-line'][0]['hull']); mk('proofD',nh,json.dumps(J)); o=run('proofD'); print(t,'|',o[0],'|',' ; '.join(sorted({l.split(' — ')[0] for l in o[1:]})))
