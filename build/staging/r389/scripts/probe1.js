require('./lib.js')(process.argv[2])(`
const S=__V.find(v=>v.id==='ship-of-the-line').hull;
const g=SHIPS_HULL.buildShip(S,{fine:true}); g.updateMatrixWorld(true);
const H=SHIPS_HULL.hullSurface(S), P=SHIPS_HULL.steelPerpendiculars(S,H); console.log(JSON.stringify(P),'rake0',H.rake(0));
console.log(JSON.stringify(S.__headRead&&{g:S.__headRead.stemGapM,c:S.__headRead.cheeks.map(c=>[c.which,c.stemYLo,c.stemYHi,c.armKneeM,c.stemX]),m:S.__headRead.mainRailTopAtStem,a:S.__headRead.lowerSideToMainRailM,s:S.__headRead.steelLowerSideToMainRailM,h:S.__headRead.holes})); console.log(JSON.stringify(S.__headTable), JSON.stringify(S.__catheadMoved));
g.traverse(o=>{ if(!o.isMesh) return; const p=o.userData.part||(o.parent&&o.parent.userData.part)||{}; const hp=o.userData.headPart; if(hp||p.key==='bowsprit'||p.key==='stempost'||p.key==='cathead'){const b=new THREE.Box3().setFromObject(o); console.log(hp?hp.kind:p.key, o.userData.part?o.userData.part.name:'', ['x','y','z'].map(a=>b.min[a].toFixed(2)+'..'+b.max[a].toFixed(2)).join('  '));}
 if(p.key==='yard'&&!globalThis.__y){const b=new THREE.Box3().setFromObject(o); if(b.max.x< -18 && b.max.z>8) console.log('yard',p.name,b.max.z.toFixed(2),b.min.y.toFixed(1));}});
for(const v of [0,.1,.3,.5,.62,.7,.8,.9,1]) console.log(v, SHIPS_HULL.surfacePoint(S,H,0,v).map(x=>+x.toFixed(2)).join(' '), '|', SHIPS_HULL.surfacePoint(S,H,0.0313,v).map(x=>+x.toFixed(2)).join(' '));
`);
