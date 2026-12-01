const fs=require('fs');const run=require('./lib.js')(process.argv[2]);const rule=fs.readFileSync(__dirname+'/rule_in.js','utf8');
console.log(run(`(()=>{const out=[],CLOTH_REPORT=[];const say=(i,n,w)=>out.push(i+': '+n+' — '+w);let nh=0;
for(const v of __V){const H=v.hull;if(!H)continue;let g;try{g=SHIPS_HULL.buildShip(H,{fine:true})}catch(e){out.push('ERR '+v.id+' '+e.message);continue}nh++;g.updateMatrixWorld(true);
${rule}
}const c={};out.forEach(s=>{const k=s.split(' — ')[0].split(': ')[1]||s;c[k]=(c[k]||0)+1});const R={};CLOTH_REPORT.forEach(r=>{const k=r[0]+' '+r[1];(R[k]=R[k]||[]).push(r[3]+'/'+r[2])});return nh+' hulls, '+out.length+' problems '+JSON.stringify(c)+'\\n'+(ARGV[1]==='r'?Object.entries(R).map(e=>e[0]+': '+e[1].join(' ')).join('\\n'):out.slice(0,12).join('\\n'))})()`));
