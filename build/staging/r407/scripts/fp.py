import os,json
W='/Users/augustgweon/Ships/docs'
man=json.load(open('/Users/augustgweon/Ships/web/fields/tiles.json'))
lv0=next(l for l in man["levels"] if l["level"]==0)["bytes"]
app=sum(os.path.getsize(os.path.join(W,p)) for p in ("index.html","js/app.js","js/route.js","js/hull.js","js/yard.js","js/shipwright.js","js/battle.js","js/sea.js","js/passage.js","js/shaders.js","js/three.min.js","css/styles.css"))
data=sum(os.path.getsize(os.path.join(W,"data",f)) for f in os.listdir(os.path.join(W,"data")) if f not in ("provenance.json","about.json"))
months=sum(os.path.getsize(os.path.join(W,"fields",f"{k}_{m:02d}.png")) for k in ("sea","wind") for m in (1,2))
print('over by', lv0+app+data+months-8600000, 'bytes')
