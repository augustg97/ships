const vm = require('vm'), fs = require('fs');
const run=W=>{const ctx = { console, Math, JSON, Float32Array, Uint16Array, Uint32Array, Int32Array, Uint8Array, Float64Array, Array, Object, Map, Set, WeakMap, Symbol, Promise, setTimeout, performance: { now: () => 0 } };
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx; ctx.document = { createElement: () => ({ getContext: () => null, style: {} }), createElementNS: () => ({ getContext: () => null, style: {} }) };
vm.createContext(ctx); for (const f of ['three.min.js','shaders.js','hull.js']) vm.runInContext(fs.readFileSync(W + '/js/' + f, 'utf8'), ctx);
ctx.V = JSON.parse(fs.readFileSync(W + '/data/vessels.json', 'utf8')).vessels.find(v=>v.id==='slave-ship'); ctx.O=[];
vm.runInContext(`const g=SHIPS_HULL.buildShip(V.hull,{fine:true});g.updateMatrixWorld(true);g.traverse(o=>{if(!o.isMesh)return;let p=null;for(let q=o;q&&!p;q=q.parent)p=q.userData&&q.userData.part;const b=new THREE.Box3().setFromObject(o);if(p&&p.key==='boat')return;O.push((p?p.key+'/'+p.name:o.name)+' '+[b.min.x,b.max.x,b.min.y,b.max.y,b.min.z,b.max.z].map(q=>q.toFixed(3)).join(' '));});`,ctx);return ctx.O;};
const a=run('old'),b=run(process.env.HOME+'/Ships/web');a.forEach((x,i)=>{if(x!==b[i])console.log(x,'\n ->',b[i]);});
