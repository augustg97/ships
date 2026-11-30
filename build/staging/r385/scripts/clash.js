const vm = require('vm'), fs = require('fs');
const ctx = { console, Math, JSON, Float32Array, Uint16Array, Uint32Array, Int32Array, Uint8Array, Float64Array, Array, Object, Map, Set, WeakMap, Symbol, Promise, setTimeout, performance: { now: () => 0 } };
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
ctx.document = { createElement: () => ({ getContext: () => null, style: {} }), createElementNS: () => ({ getContext: () => null, style: {} }) };
vm.createContext(ctx); const W = process.argv[2]; ctx.FUR = process.argv[3] === 'furled';
for (const f of ['js/three.min.js', 'js/shaders.js', 'js/hull.js']) vm.runInContext(fs.readFileSync(W + '/' + f, 'utf8'), ctx);
ctx.__V = JSON.parse(fs.readFileSync(W + '/data/vessels.json', 'utf8')).vessels;
vm.runInContext(`const V = __V.find(v => v.id === 'ship-of-the-line'); const g = SHIPS_HULL.buildShip(V.hull, { fine: true, furled: FUR }); g.updateMatrixWorld(true);
const pk = o => { for (let q = o; q; q = q.parent) if (q.userData && q.userData.part) return q.userData.part; return null; };
const KEYS = /^(breastwork|belfry|deckWay|deckGrating|braceBitts|galleyFunnel)$/, works = [], rest = [];
g.traverse(o => { if (!o.isMesh) return; const p = pk(o); if (!p) return; (KEYS.test(p.key) ? works : rest).push([o, p]); });
for (const [o, p] of works) { // each part's connected boxes: approximate by the mesh's triangles' own boxes
  const A = o.geometry.attributes.position, I = o.geometry.index, B = []; const n = I.count;
  for (let i = 0; i < n; i += 36) { if (o.name === 'bell' ) { break; } const b = new THREE.Box3(), v = new THREE.Vector3(); for (let k = i; k < Math.min(n, i + 36); k++) b.expandByPoint(v.fromBufferAttribute(A, I.getX(k)).applyMatrix4(o.matrixWorld)); B.push(b); }
  if (/hatch|bell/.test(o.name)) { B.length = 0; B.push(new THREE.Box3().setFromObject(o)); }
  const hit = {};
  for (const [q, r] of rest) { if (/^(deck|forecast)$/.test(r.key)) continue; const bb = new THREE.Box3().setFromObject(q); const a = q.geometry.attributes.position, ix = q.geometry.index, N = ix ? ix.count : a.count; const T = new THREE.Triangle(), V3 = [0,1,2].map(() => new THREE.Vector3());
    for (const b of B) { const c = b.clone().expandByScalar(-0.004); if (!bb.intersectsBox(c)) continue;
      for (let i = 0; i < N; i += 3) { for (let j = 0; j < 3; j++) V3[j].fromBufferAttribute(a, ix ? ix.getX(i + j) : i + j).applyMatrix4(q.matrixWorld); T.set(...V3); if (c.intersectsTriangle(T)) { const k = r.key + '/' + r.name; hit[k] = hit[k] || [0, ((V3[0].x+V3[1].x+V3[2].x)/3).toFixed(2), ((V3[0].y+V3[1].y+V3[2].y)/3).toFixed(2), ((V3[0].z+V3[1].z+V3[2].z)/3).toFixed(2)]; hit[k][0]++; } } } }
  console.log(p.name, o.name, JSON.stringify(hit)); }`, ctx);
