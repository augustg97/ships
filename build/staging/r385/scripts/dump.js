// parts of a hull: key/name, x/y/|z| extents, for the weather-deck furniture
const vm = require('vm'), fs = require('fs');
const ctx = { console, Math, JSON, Float32Array, Uint16Array, Uint32Array, Int32Array, Uint8Array, Float64Array, Array, Object, Map, Set, WeakMap, Symbol, Promise, setTimeout, performance: { now: () => 0 } };
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
ctx.document = { createElement: () => ({ getContext: () => null, style: {} }), createElementNS: () => ({ getContext: () => null, style: {} }) };
vm.createContext(ctx); const W = process.argv[2];
for (const f of ['js/three.min.js', 'js/shaders.js', 'js/hull.js']) vm.runInContext(fs.readFileSync(W + '/' + f, 'utf8'), ctx);
ctx.__V = JSON.parse(fs.readFileSync(W + '/data/vessels.json', 'utf8')).vessels; ctx.ID = process.argv[3]; ctx.RE = new RegExp(process.argv[4] || '.');
vm.runInContext(`const V = __V.find(v => v.id === ID); const g = SHIPS_HULL.buildShip(V.hull, { fine: true, furled: true }); g.updateMatrixWorld(true);
const M = new Map(); const v = new THREE.Vector3();
g.traverse(o => { if (!o.isMesh) return; let pk = null; for (let q = o; q && !pk; q = q.parent) pk = q.userData && q.userData.part; const k = (pk ? pk.key + '/' + pk.name : '?') ; if (!RE.test(k)) return;
 const b = new THREE.Box3().setFromObject(o); console.log(k, o.name||'', 'x', b.min.x.toFixed(2), b.max.x.toFixed(2), 'y', b.min.y.toFixed(2), b.max.y.toFixed(2), 'z', b.min.z.toFixed(2), b.max.z.toFixed(2)); });`, ctx);
