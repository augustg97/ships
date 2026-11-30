const vm = require('vm'), fs = require('fs');
const ctx = { console, Math, JSON, Float32Array, Uint16Array, Uint32Array, Int32Array, Uint8Array, Float64Array, Array, Object, Map, Set, WeakMap, Symbol, Promise, setTimeout, performance: { now: () => 0 } };
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
ctx.document = { createElement: () => ({ getContext: () => null, style: {} }), createElementNS: () => ({ getContext: () => null, style: {} }) };
vm.createContext(ctx); const W = process.argv[2];
for (const f of ['three.min.js','shaders.js', 'hull.js']) vm.runInContext(fs.readFileSync(W + (f==='hull.js'&&process.argv[3]?'/../build/staging/r384/'+process.argv[3]:'/js/' + f), 'utf8'), ctx);
ctx.__V = JSON.parse(fs.readFileSync(W + '/data/vessels.json', 'utf8')).vessels;
vm.runInContext(`for(const V of __V){if(!V.hull)continue;let g;try{g=SHIPS_HULL.buildShip(V.hull,{fine:true});}catch(e){continue;} const u=g.userData.hatchUnseated,c=g.userData.capstanUnseated; let st=[];g.traverse(o=>{if(o.userData.capstanStation)st.push(o.userData.capstanStation.u)}); console.log(V.id,JSON.stringify(u||0),c?"CAPUNSEATED":"",st.join());}`,ctx);
