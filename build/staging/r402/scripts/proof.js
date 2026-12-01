const fs=require('fs'),vm=require('vm'),R='/Users/augustgweon/Ships/build/staging/r402/';
const A=fs.readFileSync(R+'tree/audit-hulls.js','utf8'),i=A.indexOf('  /* ── A-GROUND'),j=A.indexOf('  /* ── A-WHOLE');
const load=f=>{const w={};vm.runInNewContext(fs.readFileSync(f,'utf8')+';this.S=(typeof SHADERS!=="undefined")?SHADERS:window.SHADERS',Object.assign(w,{window:w}));return w.S};
const run=s=>{const P=[];try{new Function('SHADERS','say',A.slice(i,j))(s,(...a)=>P.push(a.join(' | ')))}catch(e){P.push('THREW '+e)}return P};
const N=load(R+'tree/js/shaders.js'),H=load(R+'head/js/shaders.js');
console.log('new',run(N)); console.log('HEAD',run(H));
const L='LAND_FRAG.frag',T='LAND_VERT.vert',S='SEA_FRAG.frag';
const F={bilinear:[L,'((4.0 - 3.0 * f) * f + 1.0) * f','f'],slope:[L,'(9.0 * f - 10.0) * f','(9.0 * f - 11.0) * f'],sea:[S,'return rasterElev(','return otherElev('],island:[T,'clamp(dot(X, wy), lo, hi)','dot(X, wy)'],step:[T,'float h = ldLand(e, amp, m);','float h = max(ldLand(e, amp, m), 0.0);'],wall:[T,'min(amp, 1.4 * e) * ldDetail','amp * ldDetail'],east:[L,'vec3(gE /','vec3(-gE /'],globe:['FRAG.frag','groundCover(vec2(uv.x','otherCover(vec2(uv.x'],
 trop:[L,'vec3(0.030, 0.062, 0.018), trop','vec3(0.212, 0.196, 0.170), trop'],treeline:[L,'smoothstep(8.0, 12.0, Tw','smoothstep(2.0, 4.0, Tw'],lapse:[L,'0.0065 * max(z, 0.0)','0.0'],winter:[L,'mix(Tc, Tw, 0.5 + 0.5 * season)','Tw'],caps:[S,'pow(max(wind, 0.1), 3.41)','pow(max(wind, 0.1), 3.0)'],crest:[S,'0.60 * crestN','0.0 * crestN'],map:['FRAG.frag','capFoam(uWind','otherFoam(uWind'],marks:['FRAG.frag',' * (1.0 - smoothstep(0.0, 0.5, seen))',''],suns:['FRAG.frag','uZoom) * (1.0 - seen)','uZoom)'],desert:[L,'vec3(0.33, 0.245, 0.155)','vec3(0.085, 0.118, 0.040)']};
for(const k in F){const[f,a,b]=F[k];if(!N[f].includes(a))throw k;console.log(k,run({...N,[f]:N[f].replace(a,b)}))}
