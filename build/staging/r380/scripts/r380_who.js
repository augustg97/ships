// which parts stand at the stern between y0 and y1
const vm = require('vm'), fs = require('fs');
const ctx = { console, Math, JSON, Float32Array, Uint16Array, Uint32Array, Int32Array, Uint8Array, Float64Array, Array, Object, Map, Set, WeakMap, Symbol, Promise, setTimeout, performance: { now: () => 0 } };
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
ctx.document = { createElement: () => ({ getContext: () => null, style: {} }), createElementNS: () => ({ getContext: () => null, style: {} }) };
vm.createContext(ctx); const W = process.argv[2];
for (const f of ['three.min.js','shaders.js','hull.js']) vm.runInContext(fs.readFileSync(W + '/js/' + f, 'utf8'), ctx);
const S = JSON.parse(fs.readFileSync(W + '/data/vessels.json', 'utf8')).vessels.find(v => v.id === 'ship-of-the-line').hull;
const g = ctx.SHIPS_HULL.buildShip(S, { fine: true }); g.updateMatrixWorld(true);
g.traverse(o => { if (!o.isMesh) return; const b = new ctx.THREE.Box3().setFromObject(o); if (b.max.x < 26.8 || b.min.z > 0.6 || b.max.z < -0.6 || b.max.z - b.min.z > 2) return; let p = o; while (p && !(p.userData && p.userData.part)) p = p.parent; console.log(p && p.userData.part.key, p && p.userData.part.name, o.name, b.min.toArray().map(x => x.toFixed(2)).join(), b.max.toArray().map(x => x.toFixed(2)).join()); });
const H = ctx.SHIPS_HULL.hullSurface(S);
for (let y = 4.8; y <= 6.2; y += 0.2) { let a = 0.5, b = 1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (ctx.SHIPS_HULL.surfacePoint(S, H, 1, m)[1] < y) a = m; else b = m; } console.log('face', y.toFixed(2), ctx.SHIPS_HULL.surfacePoint(S, H, 1, a)[0].toFixed(3)); }
