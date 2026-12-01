const vm = require('vm'), fs = require('fs');
const ctx = { console, Math, JSON, Float32Array, Uint16Array, Uint32Array, Int32Array, Uint8Array, Float64Array, Array, Object, Map, Set, WeakMap, Symbol, Promise, setTimeout, performance: { now: () => 0 } };
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
ctx.document = { createElement: () => ({ getContext: () => null, style: {} }), createElementNS: () => ({ getContext: () => null, style: {} }) };
vm.createContext(ctx);
for (const f of ['three.min.js','shaders.js','hull.js']) vm.runInContext(fs.readFileSync(process.argv[2] + '/js/'+f, 'utf8'), ctx);
const V = JSON.parse(fs.readFileSync(process.argv[2] + '/data/vessels.json', 'utf8')).vessels;
for (const id of process.argv.slice(3)) { const v=V.find(x=>x.id===id); const t0=Date.now();
 const g=ctx.SHIPS_HULL.buildShip(v.hull,{fleet:true}); let n=0,t=0,o2=0; const bins=[];
 g.traverse(o=>{ if(o.isMesh){ n++; const q=o.geometry.index.count/3; t+=q; bins.push(o.material.type+':'+q); } else if(o.isLine||o.isPoints) o2++; });
 console.log(id,'meshes',n,'other',o2,'tris',Math.round(t),Date.now()-t0,'ms'); console.log('  ',bins.join(' ')); }
