const run=require('./lib.js')('/Users/augustgweon/Ships/build/staging/r391/web');
console.log(run(`(()=>{const all=__V.filter(v=>v.hull).slice().sort((a,b)=>(a.from||0)-(b.from||0));const out=[];let c=0,pL=0,pr=null;
all.forEach((v,i)=>{const L=v.hull.loa;const gap=i===0?0:Math.max(9,.3*Math.max(pL,L));const x=c+(i===0?L/2:pL/2+gap+L/2);c=x;pL=L;let g;try{g=SHIPS_HULL.buildShip(v.hull,{fine:true})}catch(e){out.push(v.id+' ERR');pr=null;return}
g.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(g);out.push(v.id+' L '+L+' x '+x.toFixed(1)+' fore '+(-b.min.x).toFixed(1)+' aft '+b.max.x.toFixed(1)+(pr!==null?' clear '+(x+b.min.x-pr).toFixed(1):''));pr=x+b.max.x});
return out.join('\\n')})()`));
