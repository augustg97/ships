const run=require('./lib.js')('/Users/augustgweon/Ships/build/staging/r390/web');
console.log(run(`(()=>{const V=__V.find(v=>v.id==='ship-of-the-line'),S=V.hull;const g=SHIPS_HULL.buildShip(S,{fine:true});g.updateMatrixWorld(true);const out=[];
const pOf=o=>{for(let q=o;q;q=q.parent)if(q.userData&&q.userData.part)return q.userData.part;return null};
const solid=[];g.traverse(o=>{if(!o.isMesh)return;const p=pOf(o);if(!p)return;if(/^(head|headCheek|planking|wale|hawse|cathead|anchor|rail|forecast|channel|channelWale)$/.test(p.key)){o.material=o.material.clone();o.material.side=2;solid.push(o)}});
let side=null;g.traverse(o=>{if(o.isMesh&&pOf(o)&&pOf(o).key==='planking')side=o});
const a=new THREE.Vector3(-35.6,9.9,.7);
const hit=(a,b)=>{const d=b.clone().sub(a),L=d.length();const rc=new THREE.Raycaster(a,d.normalize(),0,L);return rc.intersectObjects(solid,false)};
for(let x=-26.8;x<=-22.5;x+=.25){let row=x.toFixed(2)+': ';for(let y=1.0;y<=5.4;y+=.2){const r=hit(new THREE.Vector3(x,y,12),new THREE.Vector3(x,y,0))[0];if(!r){row+=' ';continue}
 const b=r.point.clone().add(new THREE.Vector3(0,0,.12));let bad=0;for(const o of [[0,0],[.06,0],[-.06,0],[0,.06],[0,-.06]]){const A=a.clone().add(new THREE.Vector3(0,o[0],o[1])),B=b.clone().add(new THREE.Vector3(0,o[0],o[1]));if(hit(A,B).length)bad++}
 row+=bad?String(bad):'.';}out.push(row)}
return out.join('\\n')})()`));
