const vm = require('vm'), fs = require('fs'), crypto=require('crypto');
function load(dir){const ctx = { console:{log(){},warn(){},error(){}}, Math, JSON, Float32Array, Uint16Array, Uint32Array, Int32Array, Uint8Array, Float64Array, Array, Object, Map, Set, WeakMap, Symbol, Promise, setTimeout, performance: { now: () => 0 } };
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
ctx.document = { createElement: () => ({ getContext: () => new Proxy({}, { get: (t, k) => k in t ? t[k] : (() => ({ addColorStop() {}, data: new Uint8ClampedArray(4 * 65536), width: 64 })), set: (t, k, v) => { t[k] = v; return true; } }), style: {} }), createElementNS: () => ({ getContext: () => new Proxy({}, { get: (t, k) => k in t ? t[k] : (() => ({ addColorStop() {}, data: new Uint8ClampedArray(4 * 65536), width: 64 })), set: (t, k, v) => { t[k] = v; return true; } }), style: {} }) };
vm.createContext(ctx); for (const f of ['three.min.js','shaders.js','hull.js']) vm.runInContext(fs.readFileSync((f==='hull.js'?dir:process.argv[2]+'/js')+'/'+f, 'utf8'), ctx); return ctx.SHIPS_HULL;}
const A=load('head'),B=load('tree/js'); const V=JSON.parse(fs.readFileSync(process.argv[2]+'/data/vessels.json','utf8')).vessels;
const H=g=>{const h=crypto.createHash('md5');let n=0;g.updateMatrixWorld(true);g.traverse(o=>{if(!o.geometry)return;n++;const a=o.geometry.attributes.position.array;h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength));h.update(JSON.stringify(o.matrixWorld.elements));});return h.digest('hex')+n;};
let bad=0,c=0; for(const v of V) for(const o of [{fine:true},{},{furled:true}]){ c++; if(H(A.buildShip(v.hull,o))!==H(B.buildShip(v.hull,o))){bad++;console.log('DIFF',v.id,JSON.stringify(o));} }
console.log(c,'builds',bad,'differ');
