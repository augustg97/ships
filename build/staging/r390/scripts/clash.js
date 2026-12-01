const run=require('./lib.js')('/Users/augustgweon/Ships/build/staging/r390/web');
console.log(run(`(()=>{const V=__V.find(v=>v.id==='ship-of-the-line'),S=V.hull;const g=SHIPS_HULL.buildShip(S,{fine:true});g.updateMatrixWorld(true);const out=[];
const pOf=o=>{for(let q=o;q;q=q.parent)if(q.userData&&q.userData.part)return q.userData.part;return null};
const solid=[],ropes=[];
g.traverse(o=>{if(!o.isMesh)return;const p=pOf(o);if(!p)return;if(['stay','tack','brace','lift','sheet','shroud','clewline','buntline','halyard','stayFit','coil'].includes(p.key)){if(p.key==='tack'||/Bobstay|shroud|guy|Martingale stay|Spritsail|Fore/.test(p.name)&&p.key==='stay')ropes.push([o,p]);return}solid.push([o,p])});
const lg=o=>{const A=o.geometry.attributes.position,L=[];for(let k=0;k<A.count;k+=8){const c=[k,k+4].map(q=>{const m=new THREE.Vector3();for(let j=q;j<q+4;j++)m.add(new THREE.Vector3().fromBufferAttribute(A,j).applyMatrix4(o.matrixWorld));return m.multiplyScalar(.25)});L.push(c)}return L};
for(const [o,p] of ropes)for(const [a,b] of lg(o)){const d=b.clone().sub(a),L=d.length();d.normalize();const rc=new THREE.Raycaster(a.clone().addScaledVector(d,.12),d,0,L-.24);
 for(const [m,q] of solid){if(/woolding|chafe|ratline/.test(q.key))continue;const s=m.material.side;m.material.side=THREE.DoubleSide;for(const h of rc.intersectObject(m,false)){out.push(p.name+' x '+q.key+'/'+JSON.stringify(m.userData.headPart||m.userData.spritPart||'')+' ['+h.point.toArray().map(x=>x.toFixed(2))+']');break}m.material.side=s}}
return out.join('\\n')})()`));
