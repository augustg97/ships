const vm = require('vm'), fs = require('fs');
const ctx = { console, Math, JSON, Float32Array, Uint16Array, Uint32Array, Int32Array, Uint8Array, Float64Array, Array, Object, Map, Set, WeakMap, Symbol, Promise, setTimeout, performance: { now: () => 0 } };
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
ctx.document = { createElement: () => ({ getContext: () => null, style: {} }), createElementNS: () => ({ getContext: () => null, style: {} }) };
vm.createContext(ctx); const W = process.argv[2];
for (const f of ['three.min.js','shaders.js','hull.js']) vm.runInContext(fs.readFileSync(W + '/js/' + f, 'utf8'), ctx);
ctx.__V = JSON.parse(fs.readFileSync(W + '/data/vessels.json', 'utf8')).vessels;
vm.runInContext(`for (const V of __V) { if (!V.hull) continue; let g; try { g = SHIPS_HULL.buildShip(V.hull, { fine: true }); } catch (e) { continue; } g.updateMatrixWorld(true);
let bm=null, dk=null; const sk=[]; g.traverse(o => { if (o.userData && o.userData.skidBoat) bm = o; const p=o.userData&&o.userData.part; if (p && /skid/i.test(p.name||'')) sk.push(o); if (p && p.key==='deck' && o.isMesh) (dk=dk||[]).push(o); });
if (!bm) continue; bm.geometry.computeBoundingBox(); const b=bm.geometry.boundingBox, P=bm.position; const a=bm.geometry.attributes.position; let tz=0; const mid=[]; let y0b=9,y1b=-9;
let trans=0; for(let i=0;i<a.count;i++){const x=a.getX(i); if (x>b.max.x-0.25) trans=Math.max(trans,2*Math.abs(a.getZ(i)));}
const at=(x)=>{let d=1e9,best=0;for(let i=0;i<a.count;i++){const q=Math.abs(a.getX(i)-x); if(q<d){d=q;best=a.getX(i);}} let lo=9,hi=-9; for(let i=0;i<a.count;i++) if(Math.abs(a.getX(i)-best)<0.12){lo=Math.min(lo,a.getY(i));hi=Math.max(hi,a.getY(i));} return [lo,hi].map(q=>q.toFixed(2)).join('..');};
const rc=new THREE.Raycaster(new THREE.Vector3(P.x,P.y+0.5+b.min.y+3,0.01),new THREE.Vector3(0,-1,0)); const h=dk?rc.intersectObjects(dk,false):[];
const BB=new THREE.Box3().setFromObject(bm); const hit={}; g.traverse(o=>{ if(!o.isMesh) return; for(let q=o;q;q=q.parent) if(q===bm) return; let pk=null; for(let q=o;q&&!pk;q=q.parent) pk=q.userData&&q.userData.part; const k=pk?(pk.key+'/'+pk.name):'-'; if(/^boat/.test(k)) return;
 const A=o.geometry.attributes.position,I=o.geometry.index,n=I?I.count:A.count,a=new THREE.Vector3(),b2=new THREE.Vector3(),c=new THREE.Vector3(),bx=BB.clone(); bx.min.x+=0.3;bx.max.x-=0.3;bx.min.z+=0.25;bx.max.z-=0.25;bx.min.y+=0.1;bx.max.y-=0.15;const t=new THREE.Triangle();
 for(let i=0;i<n;i+=3){a.fromBufferAttribute(A,I?I.getX(i):i).applyMatrix4(o.matrixWorld);b2.fromBufferAttribute(A,I?I.getX(i+1):i+1).applyMatrix4(o.matrixWorld);c.fromBufferAttribute(A,I?I.getX(i+2):i+2).applyMatrix4(o.matrixWorld);t.set(a,b2,c);if(bx.intersectsTriangle(t)) hit[k]=(hit[k]||0)+1;}});
let tr=0; const T=bm.geometry.attributes.position; for(let i=40;i<T.count;i++){} console.log(V.id, JSON.stringify(hit)); }`, ctx);
