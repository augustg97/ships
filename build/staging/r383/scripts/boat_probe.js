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
console.log(V.id, JSON.stringify(bm.userData.skidBoat), 'len',(b.max.x-b.min.x).toFixed(2),'beam',(b.max.z-b.min.z).toFixed(2),'mid',at((b.min.x+b.max.x)/2),'fore',at(b.min.x),'aft',at(b.max.x),'trans',trans.toFixed(2),'keelY',(P.y+b.min.y).toFixed(3),'deckY',h.length?h[0].point.y.toFixed(3):'-', 'skidTop', sk.map(s=>new THREE.Box3().setFromObject(s)).map(q=>q.min.y.toFixed(2)+'..'+q.max.y.toFixed(2)).join(' ')); }`, ctx);
