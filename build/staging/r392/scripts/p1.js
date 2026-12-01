const run=require('./lib.js')(process.argv[2]);
console.log(run(`(()=>{const V=__V.find(v=>v.id==='ship-of-the-line'),S=V.hull;const g=SHIPS_HULL.buildShip(S,{fine:true});g.updateMatrixWorld(true);const out=[];
g.traverse(o=>{if(!o.isMesh)return;const u=o.userData,p=u.part;if(u.standingStay){const s=u.standingStay;out.push('STAY '+s.name+' '+s.pts.map(q=>q.map(x=>x.toFixed(2)).join(',')).join(' > ')+' slope '+((s.pts[0][1]-s.pts[1][1])/(s.pts[1][0]-s.pts[0][0])).toFixed(2)+' len '+Math.hypot(s.pts[0][1]-s.pts[1][1],s.pts[1][0]-s.pts[0][0]).toFixed(2))}
 if(u.seg)out.push('seg '+JSON.stringify(u.seg).slice(0,150));
 if(p&&p.key==='sail'&&u.kind){const b=new THREE.Box3().setFromObject(o);out.push('sail '+u.kind+' x '+b.min.x.toFixed(1)+'..'+b.max.x.toFixed(1)+' y '+b.min.y.toFixed(1)+'..'+b.max.y.toFixed(1)+' z '+b.min.z.toFixed(1)+'..'+b.max.z.toFixed(1)+' '+(p.name||'')+JSON.stringify(u.staysailOn||''))}
});const H=SHIPS_HULL.hullSurface?SHIPS_HULL.hullSurface(S):null;if(H)for(const u of [0.2,0.4,0.5,0.556,0.6,0.7,0.8,0.85])out.push('u '+u+' deck '+H.deck(u).toFixed(2)+' top '+H.topDeck(u));out.push(JSON.stringify(S.islands||'').slice(0,600));return out.join('\\n')})()`));
