const vm = require('vm'), fs = require('fs');
const ctx = { console, Math, JSON, Float32Array, Uint16Array, Uint32Array, Int32Array, Uint8Array, Float64Array, Array, Object, Map, Set, WeakMap, Symbol, Promise, setTimeout, performance: { now: () => 0 } };
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
ctx.document = { createElement: () => ({ getContext: () => null, style: {} }), createElementNS: () => ({ getContext: () => null, style: {} }) };
vm.createContext(ctx);
for (const f of ['three.min.js','shaders.js','hull.js']) vm.runInContext(fs.readFileSync(process.argv[2] + '/js/' + f, 'utf8'), ctx);
const V = JSON.parse(fs.readFileSync(process.argv[2] + '/data/vessels.json', 'utf8')); const list = (V.vessels || V);
const want = process.argv.slice(3);
for (const v of list) { if (!want.includes(v.id)) continue;
  const g = ctx.SHIPS_HULL.buildShip(v.hull, { fleet: true });
  const S = g.userData.sole || [];
  const mx = S.reduce((a, b) => b[1] > a[1] ? b : a, [0, 0]);
  console.log(v.id, 'loa', v.hull.loa, 'draught', v.hull.draught, 'bodyX', g.userData.bodyX.map(x=>x.toFixed(1)), 'n', S.length, 'deepest', JSON.stringify(mx));
  console.log('  ', S.map(p => p[0] + ':' + p[1]).join(' '));
}
