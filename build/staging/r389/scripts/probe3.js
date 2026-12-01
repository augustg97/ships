require('./lib.js')(process.argv[2])(`
const S=__V.find(v=>v.id==='ship-of-the-line').hull; const g=SHIPS_HULL.buildShip(S,{fine:true}); g.updateMatrixWorld(true);
const seen={}; g.traverse(o=>{const p=o.userData.part; if(p&&['head','headCheek','bowsprit','stempost','forecast'].includes(p.key)) seen[p.key+'|'+p.name]=p.what;}); console.log(JSON.stringify(seen,null,1));
// fore course yard half span
g.traverse(o=>{const p=o.userData.part; if(p&&p.key==='yard'){const b=new THREE.Box3().setFromObject(o); if(b.min.x<-16) console.log('yard',p.name,(b.max.z-b.min.z).toFixed(2),b.min.y.toFixed(1),b.max.y.toFixed(1));}});
`);
