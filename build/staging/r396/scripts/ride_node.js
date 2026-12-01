const fs=require('fs'),vm=require('vm'),R='/Users/augustgweon/Ships/web/';
const ls=fs.readdirSync(R+'js').concat(fs.existsSync(R+'vendor')?fs.readdirSync(R+'vendor').map(f=>'../vendor/'+f):[]).filter(f=>/three/.test(f)); 
const THREE=(()=>{const m={exports:{}};const c={module:m,exports:m.exports,console,self:{},window:{},performance};vm.runInNewContext(fs.readFileSync(R+'js/'+ls[0],'utf8'),c);return c.THREE||m.exports.Object3D&&m.exports||c.self.THREE||c.window.THREE})();
const A=fs.readFileSync(R+'audit-hulls.js','utf8'),i=A.indexOf('  if (!SHIPS_PSG.rideSea'),j=A.indexOf("  /* ── A-SKY (round 394): THE GLOBE'S PASS");
const ps=fs.readFileSync(R+'js/passage.js','utf8'),k=ps.indexOf('function rideSea'),ride=ps.slice(k,ps.indexOf('\n}\n',k)+3);
const V={'new tree':x=>x,'no drift':x=>x.replace('x + D.x, z + D.y','x, z'),'axis as the yaw':x=>x.replace('Math.PI / 2 - yaw','yaw'),'pitch and roll swapped':x=>x.replace('o.rotation.x = -r.pitch; o.rotation.z = -r.roll','o.rotation.z = r.pitch; o.rotation.x = r.roll'),'no resting point':x=>x.replace('SHIPS_SEA.restAt(x + D.x, z + D.y, t, wind)','({x: x + D.x, z: z + D.y})')};
for(const n in V){const c={THREE,console,Math,window:{THREE,__SUN_REPORT:[]},problems:[]};c.say=(a,b,d)=>c.problems.push(b+': '+d);vm.createContext(c);
 vm.runInContext(fs.readFileSync(R+'js/sea.js','utf8')+'\n;var SHIPS_SEA=window.SHIPS_SEA,PSG={sea:null};'+V[n](ride)+';var SHIPS_PSG={PSG,rideSea};',c); vm.runInContext('{'+A.slice(i,j)+'}',c);
 console.log(n,c.window.__SUN_REPORT.join(),c.problems.length?c.problems:'0 problems');}
