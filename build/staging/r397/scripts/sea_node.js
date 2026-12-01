const fs=require('fs');const T='/Users/augustgweon/Ships/build/staging/r397/';
const THREE={Vector4:class{constructor(x,y,z,w){Object.assign(this,{x,y,z,w})}},Quaternion:class{},Vector3:class{}};const window={};
new Function('THREE','window',fs.readFileSync(T+'tree/js/sea.js','utf8'))(THREE,window);const S=window.SHIPS_SEA;
const B=JSON.parse(fs.readFileSync(T+'tree/data/battles.json')).battles;
for(const b of B)for(const d of b.campaign||[]){const U=.836*Math.pow(d.f,1.5),w=S.windSea(U,d.fetch*1000,d.depth,(d.w+180)*Math.PI/180);
 console.log(b.id.padEnd(12),d.d.padEnd(30),'F'+d.f,U.toFixed(1),'fetch',d.fetch,'Hs',w.Hs.toFixed(2),'Tp',w.Tp.toFixed(1),w.map(q=>q[2].toFixed(0)+'/'+q[3].toFixed(2)).join(' '));}
