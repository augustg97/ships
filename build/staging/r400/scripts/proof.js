const fs=require('fs'),vm=require('vm'),R='/Users/augustgweon/Ships/build/staging/r400/';
const A=fs.readFileSync(R+'tree/audit-hulls.js','utf8'),i=A.indexOf('  /* ── A-WAKE'),j=A.indexOf('  /* ── A-WHOLE');
const load=f=>{const w={};vm.runInNewContext(fs.readFileSync(f,'utf8')+';this.S=(typeof SHADERS!=="undefined")?SHADERS:window.SHADERS',Object.assign(w,{window:w}));return w.S['SEA_FRAG.frag']};
const run=s=>{const P=[];new Function('SHADERS','say',A.slice(i,j))({'SEA_FRAG.frag':s},(...a)=>P.push(a.join(' | ')));return P};
const N=load(R+'tree/js/shaders.js'),H=load('/Users/augustgweon/Ships/web/js/shaders.js');
const F={plus:['(1.0 - mc * t)','(1.0 + mc * t)'],gradient:['- k0 * sec * t * side','+ k0 * sec * t * side'],nyquist:['smoothstep(0.8, 3.0, length(','smoothstep(0.8, 8.0, length('],paint:['vec3(wakeS.x, 0.0, wakeS.y)','vec3(0.0)'],forgot:['0.5 * st * st * (1.0','0.0 * st * st * (1.0'],fleet:['wakeS, lost, air);','vec2(0.0), lost, air);'],bow:[') / k0, xb',') * 6.0, xb']};
console.log('new',run(N)); if(process.argv[2])return; console.log('HEAD',run(H));
for(const k in F){if(!N.includes(F[k][0]))throw k; console.log(k,run(N.replace(F[k][0],F[k][1])))}
