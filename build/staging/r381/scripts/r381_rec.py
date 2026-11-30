import json
R='/Users/augustgweon/Ships/'; B=R+'build/staging/r381/'
n=[x for x in json.load(open(B+'vessels.reformatted.json'))['vessels'] if x['id']=='ship-of-the-line'][0]['hull']['tierPorts']
t=open(B+'vessels.before.json').read()
o=[x for x in json.loads(t)['vessels'] if x['id']=='ship-of-the-line'][0]['hull']['tierPorts']
for k in ('contested','provenance'):
    a,b=[json.dumps(q[1][k],ensure_ascii=False) for q in (o,n)]
    if t.count(a)!=1: a=json.dumps(o[1][k]); b=json.dumps(n[1][k])
    assert t.count(a)==1; t=t.replace(a,b)
i=t.index('"tierPorts"'); assert t.count('"tierPorts"')==1
j=t.index('null',i); assert j-i<60
rec=json.dumps(n[0],ensure_ascii=False,indent=2).replace('\n','\n          ')
t=t[:j]+rec+t[j+4:]
d=json.loads(t); assert [x for x in d['vessels'] if x['id']=='ship-of-the-line'][0]['hull']['tierPorts']==n
open(R+'web/data/vessels.json','w').write(t)
