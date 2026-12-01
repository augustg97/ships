/* runs A-STAYSAIL-CUT (rule.js) alone, in Node, on the 74 built from a tree: node node_proof.js <web dir> */
const fs=require('fs');const run=require('./lib.js')(process.argv[2]);const rule=fs.readFileSync('/Users/augustgweon/Ships/build/staging/r392/scripts/rule.js','utf8');
console.log(run(`(()=>{const v=__V.find(v=>v.id==='ship-of-the-line'),H=v.hull,g=SHIPS_HULL.buildShip(H,{fine:true});g.updateMatrixWorld(true);const out=[];const say=(i,n,w)=>out.push(n+' — '+w),sideOf=z=>z>0?'port':'starboard';const invS=new THREE.Matrix4().copy(g.matrixWorld).invert();
${rule}
return out.length+' problems\\n'+out.join('\\n')})()`));
