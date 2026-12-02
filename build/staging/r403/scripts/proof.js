const fs=require('fs'),vm=require('vm'),R='/Users/augustgweon/Ships/build/staging/r403/';
const A=fs.readFileSync(R+'proj/web/audit-hulls.js','utf8'),i=A.indexOf('  /* ── A-SUNTINT'),j=A.indexOf('  /* ── A-GROUND');
const load=f=>{const w={};vm.runInNewContext(fs.readFileSync(f,'utf8')+';this.S=(typeof SHADERS!=="undefined")?SHADERS:window.SHADERS',Object.assign(w,{window:w}));return w.S};
// passage.js's three functions, cut out of its text and run
const P=src=>{const a=src.indexOf('const sstep'),b=src.indexOf('function sunRig');if(a<0)return {};return new Function(src.slice(a,b)+';return {sunTint,keyK,moonlit};')()};
const run=(s,psg,hull)=>{const O=[];try{new Function('SHADERS','say','SHIPS_PSG','SHIPS_HULL',A.slice(i,j))(s,(...a)=>O.push(a.join(' | ')),psg,hull)}catch(e){O.push('THREW '+e)}return O};
const N=load(R+'proj/web/js/shaders.js'),H=load('/Users/augustgweon/Ships/web/js/shaders.js');
const PN=P(fs.readFileSync(R+'proj/web/js/passage.js','utf8')),HL={SHIP_LIGHT:{uSunC:1}};
const HEADK={keyK:h=>h<0.06?0.10:Math.min(1,0.35+1.5*h)};
console.log('new',run(N,PN,HL)); console.log('HEAD',run(H,HEADK,{SHIP_LIGHT:{}}).length,run(H,HEADK,{SHIP_LIGHT:{}}));
const F={tau:['SKY_FRAG.frag','vec3(0.10, 0.15, 0.24)','vec3(0.10, 0.10, 0.10)'],airmass:['SKY_FRAG.frag','0.50572','0.0'],ref:['SKY_FRAG.frag','- 1.387','- 1.0'],
 ship:['HULL_FRAG.frag','sunOn(N) * sunVis * uSunC)','sunOn(N) * sunVis)'],sail:['SAIL_FRAG.frag','sunOn(-N) * sunVis * uSunC','sunOn(-N) * sunVis'],spec:['DECK_FRAG.frag','uSunC * spec','spec'],
 disc:['SKY_FRAG.frag','tint * beam * (1.0 - smoothstep','tint * 0.0 * (1.0 - smoothstep'],sea:['SEA_FRAG.frag','vec3 sky = skyLit(','vec3 sky = skyClear0('],glit:['SEA_FRAG.frag','exp(-SUN_TAU * airMass(','exp(-vec3(0.1) / ('],land:['LAND_FRAG.frag','mix(sunTint(L.y), vec3(1.0), moonlit(L.y))','vec3(1.0)']};
for(const k in F){const[f,a,b]=F[k];if(!N[f].includes(a))throw k;console.log(k,run({...N,[f]:N[f].split(a).join(b)},PN,HL))}
console.log('js-tint',run(N,{...PN,sunTint:h=>[1,1,1]},HL).length,'js-step',run(N,{...PN,keyK:HEADK.keyK},HL).length,'no-uSunC',run(N,PN,{SHIP_LIGHT:{}}).length);
