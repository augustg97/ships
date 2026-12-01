// A-FETCH's own source run in Node on a tree, and on that tree with one fault put in at a time
const fs=require('fs'),T=process.argv[2]+'/';
const three=fs.readdirSync(T+'js').find(f=>/^three.*\.js$/.test(f))||'';
global.self=global; global.window=global; global.document={createElementNS(){return{}}}; const THREE=require('module')._load(fs.realpathSync(T+(three?'js/'+three:'lib/three.min.js')));
const A=fs.readFileSync('/Users/augustgweon/Ships/build/staging/r397/tree/audit-hulls.js','utf8'),i=A.indexOf('  if (!SHIPS_SEA.windSea'),j=A.indexOf('  /* ── A-SKY (round 394)');
const AF=Object.getPrototypeOf(async function(){}).constructor;
async function run(name,edit){
 const files={}; for(const f of ['sea','app','battle','passage','shipwright','yard','shaders']) files[f]=fs.readFileSync(T+`js/${f}.js`,'utf8');
 files.b=fs.readFileSync(T+'data/battles.json','utf8'); const before=JSON.stringify(files); if(edit){edit(files); if(JSON.stringify(files)===before) return console.log(name,'EDIT MISSED');}
 const w={}; new Function('THREE','window',files.sea)(THREE,w); const sh=new Function(files.shaders+';return typeof SHADERS!=="undefined"?SHADERS:window.SHADERS')();
 const P=[]; const win={__SUN_REPORT:[]};
 await new AF('SHIPS_SEA','SHIPS_PSG','SHIPS_BT','SHADERS','THREE','window','say','fetch',A.slice(i,j))(w.SHIPS_SEA,{PSG:{}},{BT:{}},sh,THREE,win,(a,b,c)=>P.push([a,b,c].join(' | ')),async u=>({text:async()=>files[u.slice(3,-3)],json:async()=>JSON.parse(files.b)}));
 console.log(name.padEnd(34),P.length,'problems',win.__SUN_REPORT.join(' '),P.slice(0,1).join('').slice(0,150));
}
(async()=>{ await run('as it is'); if(process.argv[3]) return;
 await run('a day with no fetch',f=>f.b=f.b.replace(/"fetch":109(\.0)?,/,''));
 await run('no provenance',f=>f.b=f.b.replace('"seaProvenance"','"x"'));
 await run('waves across the wind',f=>f.sea=f.sea.replace('[-Math.sin(h), Math.cos(h), g','[Math.sin(h), Math.cos(h), g'));
 await run('twice the energy',f=>f.sea=f.sea.replace('Math.sqrt(Hs * Hs / 16 * e / E)','Math.sqrt(Hs * Hs / 8 * e / E)'));
 await run('roll the wrong way',f=>f.sea=f.sea.replace('o.rotation.z = f.pitch; o.rotation.x = -f.roll','o.rotation.z = f.pitch; o.rotation.x = f.roll'));
 await run('never turned',f=>f.sea=f.sea.replace("Math.PI / 2 - yaw : -yaw","Math.PI / 2 - yaw : 0"));
 await run('hull on the undrawn waves',f=>f.sea=f.sea.replace("const T = seaDrawn(sea, r || 0, mesh), D","const T = seaTable(sea), D"));
 await run('a sine of its own',f=>f.battle=f.battle.replace('o.position.y = ride.y','o.position.y = Math.sin(BT.t)'));
 await run('floatShip outside',f=>f.shipwright+='\nSHIPS_SEA.floatShip(1);');
 await run('not on her marks',f=>f.battle=f.battle.replace('-(proto.userData.waterlineY || 0)','0'));
 await run('a crest read at a vertex',f=>f.shaders=f.shaders.replace('uniform float uBack','varying float vCrest; uniform float uBack'));
 await run('no crest phase in the hull',f=>f.sea=f.sea.replace('+ crestPhase(x, z, dx, dz, k, c * k, t);','').replace('1.5 * Math.sin(k * 0.11','1.5 * Math.sin(k * 0.21'));
 await run('no uBack on the near sea',f=>f.battle=f.battle.replace('uBack: { value: 0 }',''));
})();
