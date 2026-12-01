const vm = require('vm'), fs = require('fs');
const ctx = { console, Math, JSON, Float32Array, Uint16Array, Uint32Array, Int32Array, Uint8Array, Float64Array, Array, Object, Map, Set, WeakMap, Symbol, Promise, setTimeout, performance: { now: () => 0 } };
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
ctx.document = { createElement: () => ({ getContext: () => null, style: {} }), createElementNS: () => ({ getContext: () => null, style: {} }) };
vm.createContext(ctx);
for (const f of ['three.min.js','shaders.js','hull.js']) vm.runInContext(fs.readFileSync(process.argv[2] + '/js/'+f, 'utf8'), ctx);
const V = JSON.parse(fs.readFileSync(process.argv[2] + '/data/vessels.json', 'utf8')).vessels;
for (const id of process.argv.slice(3)) { const v=V.find(x=>x.id===id); const R={};
 for (const fine of [false,true]) { const t0=Date.now(); const g=ctx.SHIPS_HULL.buildShip(v.hull,{fine,furled:['trireme','galley','galleass','panokseon','sekibune'].includes(id)}); let n=0,t=0,K={};
  g.traverse(o=>{ if(o.isMesh||o.isLineSegments||o.isInstancedMesh){ n++; const q=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3*(o.count||1); t+=q; let p=o,k='-'; while(p){ if(p.userData&&p.userData.part){k=p.userData.part.key;break;} p=p.parent;} K[k]=(K[k]||0)+1; } });
  R[fine]=K; if(fine){const T={};g.traverse(o=>{if(!(o.isMesh||o.isInstancedMesh))return;const q=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3*(o.count||1);let p=o,k='-';while(p){if(p.userData&&p.userData.part){k=p.userData.part.key;break;}p=p.parent;}T[k]=(T[k]||0)+q;});console.log('  T',Object.entries(T).map(([k,c])=>k+':'+Math.round(c)).join(' '));const M=new Set();g.traverse(o=>o.isMesh&&M.add(o.material.uuid));console.log('  mats',M.size);} console.log(id,fine?'fine':'coarse','meshes',n,'tris',Math.round(t),Date.now()-t0,'ms'); }
 console.log('  only fine:',Object.keys(R.true).filter(k=>!R.false[k]).map(k=>k+':'+R.true[k]).join(' '));
 console.log('  coarse:',Object.entries(R.false).map(([k,c])=>k+':'+c+'/'+(R.true[k]||0)).join(' '));
}
