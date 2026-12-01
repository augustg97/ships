/* runs A-BERTH in Node with and without the 74's shift */
const fs=require('fs');const run=require('./lib.js')('/Users/augustgweon/Ships/build/staging/r390/web');
const A=fs.readFileSync('/Users/augustgweon/Ships/build/staging/r390/audit.new.js','utf8');const i=A.indexOf("  if (typeof SW !== 'undefined' && SW.layout"),j=A.indexOf('  return { problems, checked: rows.length, rows };');
const block=A.slice(i,j);
console.log(run(`(()=>{const res=[];for(const shift of [false,true]){const SW={layout:[]},out=[];const say=(a,n,w)=>out.push(a+': '+n+' — '+w);let c=0,p=0;
__V.filter(v=>v.hull).slice().sort((a,b)=>(a.from||0)-(b.from||0)).forEach((v,i)=>{const L=v.hull.loa,gap=i===0?0:Math.max(9,.3*Math.max(p,L)),x=c+(i===0?L/2:p/2+gap+L/2);c=x;p=L;const G=shift?SHIPS_HULL.spritOf(v.hull,null):null,r=G?-G.at(G.s1,G.off).x-L/2:0;SW.layout.push({id:v.id,v,x:x+Math.max(0,r)/2})});
${block}
res.push((shift?'berths as published':'berths as at HEAD')+': '+out.join(' | '))}return res.join('\\n')})()`));
