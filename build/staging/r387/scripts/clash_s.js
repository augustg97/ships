const vm = require('vm'), fs = require('fs');
const ctx = { console, Math, JSON, Float32Array, Uint16Array, Uint32Array, Int32Array, Uint8Array, Float64Array, Array, Object, Map, Set, WeakMap, Symbol, Promise, setTimeout, performance: { now: () => 0 } };
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
ctx.document = { createElement: () => ({ getContext: () => null, style: {} }), createElementNS: () => ({ getContext: () => null, style: {} }) };
vm.createContext(ctx); const W = process.argv[2]; ctx.FUR = process.argv[3] === 'furled';
for (const f of ['js/three.min.js', 'js/shaders.js', 'js/hull.js']) vm.runInContext(fs.readFileSync(W + '/' + f, 'utf8'), ctx);
ctx.__V = JSON.parse(fs.readFileSync(W + '/data/vessels.json', 'utf8')).vessels;
vm.runInContext(`const V = __V.find(v => v.id === 'ship-of-the-line'); const g = SHIPS_HULL.buildShip(V.hull, { fine: true, furled: FUR }); g.updateMatrixWorld(true);
const pk = o => { for (let q = o; q; q = q.parent) if (q.userData && q.userData.part) return q.userData.part; return null; };
const ropes=[], rest=[];
g.traverse(o => { if (!o.isMesh) return; const p = pk(o); if (!p) return; if (p.key==='shroud' && o.userData.segs) o.userData.segs.forEach((q,i)=>ropes.push(['shroud m'+o.userData.mast+' #'+i,[q[1],q[0]]])); else if (o.userData.standingStay) ropes.push([o.userData.standingStay.name, o.userData.standingStay.pts]); else if (o.userData.standingBackstays) for (const b of o.userData.standingBackstays.list) ropes.push([p.name+' '+b.side+'/'+b.k, b.pts]); else if (!/^(shroud|ratline|brace|halyard|sheet|clew|bunt|lift|tack|stay|stayFit|fall|footrope|reef|bowline|gear|jeer|line|coil)/i.test(p.key)) { o.material = new THREE.MeshBasicMaterial({side:THREE.DoubleSide}); o.geometry.computeBoundingSphere(); rest.push([o,p]); } });
const rc = new THREE.Raycaster();
for (const [n, pts] of ropes) { const hit = {}; for (let i=0;i+1<pts.length;i++) { const a=new THREE.Vector3(...pts[i]), b=new THREE.Vector3(...pts[i+1]), d=b.clone().sub(a), L=d.length(); d.normalize(); rc.set(a,d); rc.near=0; rc.far=L;
  for (const [o,p] of rest) for (const h of rc.intersectObject(o,false)) { if (p.key==='mast' && i===0 && h.distance<1.0) continue; const k=p.key+'/'+p.name+(p.key==='mast'?JSON.stringify(o.userData.seg&&[o.userData.seg.mi,o.userData.seg.si]):''); (hit[k]=hit[k]||[]).push(i+':'+h.distance.toFixed(2)+'@'+h.point.toArray().map(q=>q.toFixed(1)).join(',')); } }
  if (Object.keys(hit).length) console.log(n, JSON.stringify(hit).slice(0,400)); }
console.log('ropes', ropes.length);`, ctx);
