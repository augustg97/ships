const vm = require('vm'), fs = require('fs');
const ctx = { console, Math, JSON, Float32Array, Uint16Array, Uint32Array, Int32Array, Uint8Array, Float64Array, Array, Object, Map, Set, WeakMap, Symbol, Promise, setTimeout, performance: { now: () => 0 } };
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
ctx.document = { createElement: () => ({ getContext: () => null, style: {} }), createElementNS: () => ({ getContext: () => null, style: {} }) };
vm.createContext(ctx); const W = process.argv[2];
for (const f of ['three.min.js','shaders.js']) vm.runInContext(fs.readFileSync(W + '/js/' + f, 'utf8'), ctx);
let t = fs.readFileSync(W + '/js/hull.js', 'utf8');
t = t.replace('const GUN_BARREL_GEO = new Map();', 'const GUN_BARREL_GEO = new Map(); globalThis.__pr = gunBarrelProfile;');
vm.runInContext(t, ctx);
for (const [lb, ft, inch, cwt, q, l] of [[42,10,0,55,1,12],[32,9,6,53,3,23],[24,9,5,48,0,0],[18,9,0,41,1,8],[12,9,0,32,3,3],[9,8,5,23,2,2],[6,7,0,17,1,14]]) {
  const D = 0.1016 * Math.cbrt(lb / 9), c = D * 1.05, len = (ft * 12 + inch) * 0.0254, P = ctx.__pr(len, c * (0.5 + 16 / 14));
  let V = 0; for (let i = 0; i + 1 < P.pts.length; i++) { const [a, ya] = P.pts[i], [b, yb] = P.pts[i + 1]; V += Math.PI * (yb - ya) * (a * a + a * b + b * b) / 3; }
  /* the profile bores only 4 calibres; take the rest of the bore out: Armstrong's bore runs to about a calibre+ short of the base ring */
  const boreLen = len - c * (16 / 14) - 4 * c - 0; V -= Math.PI * c * c / 4 * boreLen;
  const tr = 2 * Math.PI * c * c / 4 * c; const kg = (V + tr) * 7425 * 1, want = (cwt * 112 + q * 28 + l) * 0.45359;
  console.log(lb, 'calibre in', (c / 0.0254).toFixed(3), 'L/c', (len / c).toFixed(1), 'kg', kg.toFixed(0), 'Falconer', want.toFixed(0), (kg / want).toFixed(3));
}
