import json
p='/Users/augustgweon/Ships/web/data/battles.json'; raw=open(p,encoding='utf-8').read(); b=json.loads(raw)
dump=lambda o: json.dumps(o,separators=(",",":"),ensure_ascii=False)
a=[x for x in b['battles'] if x['id']=='armada'][0]['anchoring']
old="On 6 August the same narrative has the Armada only dropping anchor, so the model has each ship ride to one. No account of 6 or 7 August records the English anchoring on more than one."
assert a['moorProvenance'].endswith(old)
a['moorProvenance']=a['moorProvenance'].replace(old,"On 6 August the same narrative has the Duke decide “to drop anchor in the haven of Calais”, and the second anchors go out the next day, so on 6 August the model has each ship ride to one. No record of how the English fleet rode on either night has been found, and the model has each English ship ride to one anchor.")
m=[x for x in b['battles'] if x['id']=='myeongnyang'][0]['anchoring']
assert m['contested'].startswith("The ratio is not recorded for either battle.")
m['contested']="The ratio of cable to depth is not recorded for 1597, and neither is the number of anchors each Korean ship rode to. The model swings every ship round one."
out=dump(b); open(p,'w',encoding='utf-8').write(out+('\n' if raw.endswith('\n') else '')); print('ok')
