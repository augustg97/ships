const vm = require('vm'), fs = require('fs');
const ctx = { console, Math, JSON, Float32Array, Uint16Array, Uint32Array, Int32Array, Uint8Array, Float64Array, Array, Object, Map, Set, WeakMap, Symbol, Promise, setTimeout, performance: { now: () => 0 } };
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
ctx.document = { createElement: () => ({ getContext: () => null, style: {} }), createElementNS: () => ({ getContext: () => null, style: {} }) };
vm.createContext(ctx); const W = process.argv[2];
for (const f of ['three.min.js','shaders.js', 'hull.js']) vm.runInContext(fs.readFileSync(W + (f==='hull.js'&&process.argv[3]?'/../build/staging/r384/'+process.argv[3]:'/js/' + f), 'utf8'), ctx);
ctx.__V = JSON.parse(fs.readFileSync(W + '/data/vessels.json', 'utf8')).vessels;
vm.runInContext(`for (const V of __V) { if (!V.hull) continue; let g; try { g = SHIPS_HULL.buildShip(V.hull, { fine: true, furled:true }); } catch (e) { console.log(V.id,'ERR',e.message); continue; } g.updateMatrixWorld(true);
const gr=[],dk=[]; g.traverse(o=>{const p=o.userData&&o.userData.part; if(p&&p.key==='grating'&&!o.parent.userData.part) gr.push(o); if(p&&p.key==='deck'&&o.isMesh) dk.push(o);});
if(!gr.length) continue; console.log('##',V.id,'L',V.hull.lwl,'B',V.hull.beam,'year',V.hull.year);
for(const m of gr){ const bb=new THREE.Box3().setFromObject(m); const rc=new THREE.Raycaster(); const ray=(x,z)=>{rc.set(new THREE.Vector3(x,60,z),new THREE.Vector3(0,-1,0)); const h=rc.intersectObjects(dk,false); return h.length?h.reduce((a,q)=>Math.abs(q.point.y-bb.max.y)<Math.abs(a-bb.max.y)?q.point.y:a,1e9):null;};
 const xs=[bb.min.x,(bb.min.x+bb.max.x)/2,bb.max.x], d=[]; for(const z of [0,bb.max.z]) for(const x of xs){const y=ray(x,z); d.push(y==null?'none':(bb.max.y-y).toFixed(2));}
 const hit={}; const box=bb.clone(); box.min.y=bb.max.y-0.12; box.max.y=bb.max.y+0.25; const t=new THREE.Triangle(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
 g.traverse(o=>{ if(!o.isMesh) return; for(let q=o;q;q=q.parent) if(q===m) return; let pk=null; for(let q=o;q&&!pk;q=q.parent) pk=q.userData&&q.userData.part; const k=pk?(pk.key+(pk.key==='deck'||pk.key==='planking'?'':'/'+pk.name)):'-'; if(k==='deck') return; if(!new THREE.Box3().setFromObject(o).intersectsBox(box)) return;
 const A=o.geometry.attributes.position,I=o.geometry.index,n=I?I.count:A.count; for(let i=0;i<n;i+=3){a.fromBufferAttribute(A,I?I.getX(i):i).applyMatrix4(o.matrixWorld);b.fromBufferAttribute(A,I?I.getX(i+1):i+1).applyMatrix4(o.matrixWorld);c.fromBufferAttribute(A,I?I.getX(i+2):i+2).applyMatrix4(o.matrixWorld);t.set(a,b,c);if(box.intersectsTriangle(t)){hit[k]=(hit[k]||0)+1;}}});
 console.log('  x',bb.min.x.toFixed(2),bb.max.x.toFixed(2),'u',(((bb.min.x+bb.max.x)/2)/V.hull.lwl+0.5).toFixed(3),'halfw',bb.max.z.toFixed(2),'top over deck c/l',d.slice(0,3).join(' '),'edge',d.slice(3).join(' '),JSON.stringify(hit)); } }`, ctx);
