const fs=require('fs');const run=require('./lib.js')(process.argv[2]);const rule=fs.readFileSync(__dirname+'/rule_in.js','utf8');
console.log(run(`(()=>{const out=[];const say=(i,n,w)=>out.push(i+': '+n+' — '+w);let nh=0;
for(const v of __V){const H=v.hull;if(!H)continue;let g;try{g=SHIPS_HULL.buildShip(H,{fine:true})}catch(e){out.push('ERR '+v.id+' '+e.message);continue}nh++;g.updateMatrixWorld(true);
${rule}
}const c={};out.forEach(s=>{const k=s.split(' — ')[0].split(': ')[1]||s;c[k]=(c[k]||0)+1});return nh+' hulls, '+out.length+' problems '+JSON.stringify(c)+'\\n'+(out.slice(0,12).join('\\n'))})()`));
