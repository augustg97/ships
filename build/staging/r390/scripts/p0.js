const run=require('./lib.js')(process.argv[2]||'/Users/augustgweon/Ships/build/staging/r390/web');
console.log(run(`(()=>{const V=__V.find(v=>v.id==='ship-of-the-line'),S=V.hull;const g=SHIPS_HULL.buildShip(S,{fine:true});g.updateMatrixWorld(true);const out=[];
g.traverse(o=>{if(!o.isMesh)return;let p=o,K=null;while(p&&!K){K=p.userData.part;p=p.parent}if(!K)return;const b=new THREE.Box3().setFromObject(o);if(/bowsprit|head$|yard|jib|cathead|anchor/i.test(K.key)||b.min.x<-24)out.push(K.key+' | '+K.name+' | '+JSON.stringify(o.userData.headPart||o.userData.yard||'')+' '+b.min.toArray().map(q=>q.toFixed(2))+' .. '+b.max.toArray().map(q=>q.toFixed(2)))});
return out.join('\\n')})()`));
