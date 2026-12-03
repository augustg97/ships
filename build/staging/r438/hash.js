const vm = require('vm'), fs = require('fs'), crypto = require('crypto');
const ctx = { console: { log(){}, warn(){} }, Math, JSON, Float32Array, Uint16Array, Uint32Array, Int32Array, Uint8Array, Float64Array, Array, Object, Map, Set, WeakMap, Symbol, Promise, setTimeout, performance: { now: () => 0 } };
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
ctx.document = { createElement: () => ({ getContext: () => null, style: {} }), createElementNS: () => ({ getContext: () => null, style: {} }) };
vm.createContext(ctx);
for (const f of ['three.min.js','shaders.js','hull.js']) vm.runInContext(fs.readFileSync(process.argv[2] + '/js/' + f, 'utf8'), ctx);
const V = JSON.parse(fs.readFileSync(process.argv[2] + '/data/vessels.json', 'utf8')); const list = (V.vessels || V);
for (const v of list) { if (!v.hull) continue; let g;
  for (const furled of [false, true]) {
  try { g = ctx.SHIPS_HULL.buildShip(v.hull, { fleet: true, furled }); } catch (e) { process.stdout.write(v.id + ' ERR\n'); continue; }
  const h = crypto.createHash('md5'); let n = 0;
  g.traverse(o => { if (o.geometry) { const p = o.geometry.attributes.position; h.update(Buffer.from(p.array.buffer)); n += p.count; if (o.geometry.index) h.update(Buffer.from(o.geometry.index.array.buffer)); } });
  const u = Object.assign({}, g.userData); delete u.sole;
  process.stdout.write(`${v.id} ${furled} ${n} ${h.digest('hex')} ${crypto.createHash('md5').update(JSON.stringify(u)).digest('hex')}\n`); } }
