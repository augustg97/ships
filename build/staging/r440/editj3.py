import json
p='/Users/augustgweon/Ships/web/data/battles.json'; raw=open(p,encoding='utf-8').read(); b=json.loads(raw)
dump=lambda o: json.dumps(o,separators=(",",":"),ensure_ascii=False)
a=[x for x in b['battles'] if x['id']=='armada'][0]
d=a['campaign'][8]
old="Between eleven at night and midnight, eight fireships come down on the wind and the tide together. Not one Spanish ship burns. Almost every one cuts its cable to get clear, and leaves an anchor on the bottom."
assert d['t'].startswith(old), d['t']
d['t']=d['t'].replace(old,"Through the day the wind and the current freshen, and each Spanish ship puts out a second anchor. Between eleven at night and midnight, eight fireships come down on the wind and the tide together. Not one Spanish ship burns. Almost every one cuts its cables to get clear, and the fleet leaves nearly 300 anchors on the bottom.")
A=a['anchoring']
k="It does not say how the second anchor was laid."
assert A['moorProvenance'].count(k)==1
A['moorProvenance']=A['moorProvenance'].replace(k,"When the fireships came down, the same narrative has the Duke order “the cables to be cut” and the fleet sail, “leaving nearly 300 anchors behind them”: about two for each ship of a fleet of some 130. "+k)
out=dump(b); open(p,'w',encoding='utf-8').write(out+('\n' if raw.endswith('\n') else '')); print('ok')
