const fs=require('fs'),vm=require('vm'),R='/Users/augustgweon/Ships/build/staging/r401/';
const A=fs.readFileSync(R+'tree/audit-hulls.js','utf8'),i=A.indexOf('  /* ── A-GLITTER'),j=A.indexOf('  /* ── A-WHOLE');
const load=f=>{const w={};vm.runInNewContext(fs.readFileSync(f,'utf8')+';this.S=(typeof SHADERS!=="undefined")?SHADERS:window.SHADERS',Object.assign(w,{window:w}));return w.S};
const run=(s,d)=>{const P=[];new Function('SHADERS','say','SHIPS_BT',A.slice(i,j))(s,(...a)=>P.push(a.join(' | ')),{BT:{scene:{fog:{density:d||0.0000725}}}});return P};
const N=load(R+'tree/js/shaders.js'),H=load('/Users/augustgweon/Ships/web/js/shaders.js');
console.log('new',run(N)); console.log('HEAD',run(H,0.00042));
const F={width:['SEA_FRAG.frag','0.00512 * uWind','0.0112 * uWind'],lobe:['SEA_FRAG.frag','3.14159 * s2 * nh','3.14159 * nh'],fres:['SEA_FRAG.frag','clamp(dot(V, Hv)','clamp(dot(N, V)'],twice:['SEA_FRAG.frag','s2all - shownS','s2all'],sky:['SEA_FRAG.frag','mix(body, sky, fres)','mix(body, sky, fres * 0.7)'],dome:['SKY_FRAG.frag','vec3 col = skyClear(h)','vec3 col = vec3(h)'],air:['BT_LAND_FRAG.frag','haze(dist)','1.0 - exp(-dist / 2400.0)'],land:['LAND_FRAG.frag','skyClear(0.0) * atmoBright(uSun)','vec3(0.36, 0.47, 0.585)'],sand:['BT_LAND_FRAG.frag',', max(smoothstep(0.8, uShoreHi, e0), 1.0 - smoothstep(0.0, 2.0, by))',', smoothstep(0.8, uShoreHi, e0)']};
for(const k in F){const[f,a,b]=F[k];if(!N[f].includes(a))throw k;console.log(k,run({...N,[f]:N[f].replace(a,b)}))}
console.log('fog',run(N,0.00042));
