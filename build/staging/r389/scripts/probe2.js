require('./lib.js')(process.argv[2])(`
const S=__V.find(v=>v.id==='ship-of-the-line').hull;
const g=SHIPS_HULL.buildShip(S,{fine:true}); g.updateMatrixWorld(true);
const H=SHIPS_HULL.hullSurface(S); console.log(JSON.stringify(S.__beakhead));
const B=S.__beakhead, hit={}; const v=new THREE.Vector3();
g.traverse(o=>{ if(!o.isMesh) return; let p=o,k=null; while(p){ if(p.userData.part){k=p.userData.part.key+'/'+p.userData.part.name;break;} p=p.parent;} const a=o.geometry.attributes.position; if(!a) return; let n=0,x0=9,y1=-9; for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld); if(v.x<B.xB-0.06&&v.x>-27.2&&v.y>B.yF+0.1){n++;x0=Math.min(x0,v.x);y1=Math.max(y1,v.y);}} if(n) hit[k]=(hit[k]||0)+n; if(o.userData.beak){const b=new THREE.Box3().setFromObject(o);console.log(o.userData.beak.kind,['x','y','z'].map(a=>b.min[a].toFixed(2)+'..'+b.max[a].toFixed(2)).join('  '));}});
console.log(JSON.stringify(hit,null,0));
`);
