const vm = require('vm'), fs = require('fs');
const ctx = { console, Math, JSON, Float32Array, Uint16Array, Uint32Array, Int32Array, Uint8Array, Float64Array, Array, Object, Map, Set, WeakMap, Symbol, Promise, setTimeout, performance: { now: () => 0 } };
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
ctx.document = { createElement: () => ({ getContext: () => null, style: {} }), createElementNS: () => ({ getContext: () => null, style: {} }) };
vm.createContext(ctx); const W = process.argv[2];
for (const f of ['three.min.js','shaders.js','hull.js']) vm.runInContext(fs.readFileSync(W + '/js/' + f, 'utf8'), ctx);
ctx.__S = JSON.parse(fs.readFileSync(W + '/data/vessels.json', 'utf8')).vessels.find(v => v.id === 'ship-of-the-line').hull;
vm.runInContext(`{ const g = SHIPS_HULL.buildShip(__S, { fine: true }); g.updateMatrixWorld(true); const decks = [], cars = [];
g.traverse(o => { if (!o.isMesh) return; let p = null; for (let q = o; q && !p; q = q.parent) p = q.userData && q.userData.part;
 if (p && p.key === 'deck' && !/Waterplane|Gunwale|log/i.test(p.name || '') || o.userData.islandDeck) { o.material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); decks.push(o); } if (o.userData.carriage) cars.push(o); });
const rc = new THREE.Raycaster();
for (const o of cars) { const c = o.userData.carriage; if (c.sgn < 0) continue; const out = [];
  for (const s of [0.15, 0.6, 1.2, 1.8, 2.2]) { rc.set(new THREE.Vector3(c.x, c.yDeck + 1.2, c.sgn * (c.zFace - s)), new THREE.Vector3(0, -1, 0)); const h = rc.intersectObjects(decks, false); out.push(h.length ? (h[0].point.y - c.yDeck).toFixed(3) : 'none'); }
  console.log(c.x.toFixed(2), 'deck', c.yDeck.toFixed(2), 'axis', (c.yAxis-c.yDeck).toFixed(3), 'truck', c.muller.truckFore, out.join(' ')); } }`, ctx);
