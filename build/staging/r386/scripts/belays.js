// belays of a hull: rail, mast, part, side, pin
const vm = require('vm'), fs = require('fs');
const ctx = { console, Math, JSON, Float32Array, Uint16Array, Uint32Array, Int32Array, Uint8Array, Float64Array, Array, Object, Map, Set, WeakMap, Symbol, Promise, setTimeout, performance: { now: () => 0 } };
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
ctx.document = { createElement: () => ({ getContext: () => null, style: {} }), createElementNS: () => ({ getContext: () => null, style: {} }) };
vm.createContext(ctx); const W = process.argv[2];
for (const f of ['js/three.min.js', 'js/shaders.js', 'js/hull.js']) vm.runInContext(fs.readFileSync(W + '/' + f, 'utf8'), ctx);
ctx.__V = JSON.parse(fs.readFileSync(W + '/data/vessels.json', 'utf8')).vessels; ctx.ID = process.argv[3]; ctx.FU = process.argv[4] === 'furled';
vm.runInContext(`const V = __V.find(v => v.id === ID); const g = SHIPS_HULL.buildShip(V.hull, { fine: true, furled: FU });
g.traverse(o => { if (!o.isMesh) return; const u=o.userData; if (u.fifeRail && u.pins) console.log('FIFE', JSON.stringify({...u.fifeRail, from:0, pins:u.fifeRail.pins.length, rails:u.fifeRail.rails.length})); for (const b of (u.belays||[])) console.log('M'+b.mast, b.rail, b.side, b.part, b.pin.join(' '), b.lead); });`, ctx);
