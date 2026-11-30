const vm = require('vm'), fs = require('fs');
const ctx = { console, Math, JSON, Float32Array, Uint16Array, Uint32Array, Int32Array, Uint8Array, Float64Array, Array, Object, Map, Set, WeakMap, Symbol, Promise, setTimeout, performance: { now: () => 0 } };
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
ctx.document = { createElement: () => ({ getContext: () => null, style: {} }), createElementNS: () => ({ getContext: () => null, style: {} }) };
vm.createContext(ctx); const W = process.argv[2];
for (const f of ['three.min.js','shaders.js', 'hull.js']) vm.runInContext(fs.readFileSync(W + (f==='hull.js'&&process.argv[3]?'/../build/staging/r384/'+process.argv[3]:'/js/' + f), 'utf8'), ctx);
ctx.__V = JSON.parse(fs.readFileSync(W + '/data/vessels.json', 'utf8')).vessels;
vm.runInContext(`for(const V of __V){if(!['fluyt','slave-ship','carrack','ship-of-the-line'].includes(V.id))continue;const S=V.hull,H=SHIPS_HULL.hullSurface(S);console.log(V.id,[.1,.15,.2,.25,.3,.35,.4,.45,.5,.55,.6,.65,.7,.75,.8,.85].map(u=>H.deck(u).toFixed(2)).join(" "),"rake",H.rake(.115).toFixed(2),H.rake(.556).toFixed(2));}`,ctx);
