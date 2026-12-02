// r404: run battle.js's sun law in Node against known values
const fs=require('fs'),src=fs.readFileSync(process.argv[2],'utf8');
const pick=n=>{const i=src.indexOf('function '+n+'(');let d=0,j=src.indexOf('{',i);for(;j<src.length;j++){if(src[j]=='{')d++;if(src[j]=='}'&&--d==0)break;}return src.slice(i,j+1);};
const THREE={Vector3:class{constructor(x,y,z){this.x=x;this.y=y;this.z=z}}};
const f=new Function('THREE',"const BT_FALLBACK_H=10;const SUN_AT={ rise: [-0.833, 0], set: [-0.833, 1], light: [-6, 0], dark: [-6, 1] };"+pick('sunDecl')+pick('sunEvent')+pick('btSunOf')+";return {sunDecl,btSunOf};")(THREE);
const deg=x=>x*180/Math.PI;
const bj=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
// NOAA reference: declination 21 Jun ~ +23.44, 21 Mar ~ +0.1, 21 Dec ~ -23.44, 17 Oct ~ -9.2
for(const md of [[3,21],[6,21],[9,21],[10,17],[12,21],[8,8]]) console.log('decl',md,deg(f.sunDecl(md,2000)).toFixed(2));
console.log('decl 480BC Jun21', deg(f.sunDecl([6,21],-480)).toFixed(2));
for(const b of bj.battles){ if(!b.campaign) continue; b.campaign.forEach((d,i)=>{const s=f.btSunOf(b,d),v=s.dir;const el=deg(Math.asin(v.y)),az=(deg(Math.atan2(-v.x,v.z))+360)%360;
 console.log(b.id,i,d.d.slice(0,26).padEnd(26),s.kind.padEnd(9),'hr',s.hr.toFixed(2),'el',el.toFixed(1),'az',az.toFixed(0),'|v|',Math.hypot(v.x,v.y,v.z).toFixed(4));});}
