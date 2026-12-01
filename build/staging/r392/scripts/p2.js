const run=require('./lib.js')(process.argv[2]);
console.log(run(`(()=>{const V=__V.find(v=>v.id==='ship-of-the-line'),S=V.hull;const g=SHIPS_HULL.buildShip(S,{fine:true});g.updateMatrixWorld(true);const out=[];
const pOf=o=>{for(let q=o;q;q=q.parent)if(q.userData&&q.userData.part)return q.userData.part;return null};
const solid=[],cut=[],gear=[];
g.traverse(o=>{if(!o.isMesh)return;const p=pOf(o);if(!p)return;if(o.userData.staysailOn&&o.userData.kind!=='furl')cut.push(o);else if(o.userData.staysailGear)gear.push(o);else if(!['staysailGear','stayFit','coil'].includes(p.key))solid.push([o,p])});
const rc=new THREE.Raycaster();const hitAll=(a,b,skip)=>{const d=b.clone().sub(a),L=d.length();if(L<1e-6)return[];rc.set(a,d.normalize());rc.far=L;const H={};for(const [m,p] of solid){if(skip&&skip.test(p.key))continue;const s=m.material.side;m.material.side=2;const h=rc.intersectObject(m,false);m.material.side=s;if(h.length){const k=p.key+(p.name&&p.name!==p.key?':'+p.name:'')+(m.userData.mastX!==undefined?'@'+(+m.userData.mastX).toFixed(0):'');(H[k]=H[k]||[]).push(h[0].point)}}return H};
for(const o of cut){const A=o.geometry.attributes.position,row=Math.round(Math.sqrt(A.count)),P=[];for(let i=0;i<A.count;i++)P.push(new THREE.Vector3().fromBufferAttribute(A,i).applyMatrix4(o.matrixWorld));
 const R=o.userData.kind==='quad'?{tack:0,nock:row-1,peek:row*row-1,clew:row*(row-1)}:{tack:row-1,peek:0,clew:row*(row-1)};
 out.push('== '+o.userData.part.name+' '+Object.entries(R).map(([k,i])=>k+' '+P[i].toArray().map(x=>x.toFixed(1)).join(',')).join(' | ')+' sNock '+(o.userData.staysailCut.sNock.toFixed(2))+' of '+o.userData.staysailCut.len.toFixed(1));
 const T={};for(let i=1;i<row-1;i+=2)for(const [a,b] of [[P[i*row+1],P[i*row+row-2]],[P[row+i],P[(row-2)*row+i]]]){}
 for(let i=1;i<row;i+=2)for(let j=1;j<row;j+=2)for(const [a,b] of [[i*row+j,i*row+j-1],[i*row+j,(i-1)*row+j]]){const H=hitAll(P[a],P[b]);for(const k in H){T[k]=T[k]||[0,H[k][0]];T[k][0]++}}
 for(const k in T)out.push('   '+k+' x'+T[k][0]+' at '+T[k][1].toArray().map(x=>x.toFixed(1)).join(','));
}
for(const a of cut){}
for(const o of gear)for(const s of o.userData.staysailGear.segs){const a=new THREE.Vector3(...s[0]),b=new THREE.Vector3(...s[1]),d=b.clone().sub(a).normalize(),H=hitAll(a.clone().addScaledVector(d,.25),b.clone().addScaledVector(d,-.25));out.push('-- '+o.userData.staysailGear.name+' '+o.userData.staysailGear.kind+' '+JSON.stringify(s)+' '+Object.entries(H).map(([k,v])=>k+'@'+v[0].toArray().map(x=>x.toFixed(1))).join(' ; '))}
/* cut against cut */
for(const a of cut)for(const b of cut){if(a===b)continue;const A=a.geometry.attributes.position,row=Math.round(Math.sqrt(A.count));let n=0,w=null;const P=i=>new THREE.Vector3().fromBufferAttribute(A,i).applyMatrix4(a.matrixWorld);b.material.side=2;for(let i=1;i<row;i+=2)for(let j=1;j<row;j+=2)for(const q of [i*row+j-1,(i-1)*row+j]){const p=P(i*row+j),e=P(q),d=e.clone().sub(p),L=d.length();rc.set(p,d.normalize());rc.far=L;const h=rc.intersectObject(b,false);if(h.length){n++;w=h[0].point}}if(n)out.push('XX '+a.userData.part.name+' through '+b.userData.part.name+' x'+n+' '+w.toArray().map(x=>x.toFixed(1)))}
return out.join('\\n')})()`));
