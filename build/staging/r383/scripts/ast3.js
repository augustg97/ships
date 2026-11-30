const fs=require('fs'),cp=require('child_process');const acorn=require('internal/deps/acorn/acorn/dist/acorn');
const strip=(k,v)=>(k==='start'||k==='end'||k==='raw')?undefined:(typeof v==='bigint'?String(v):(v instanceof RegExp?String(v):v));
const p=s=>JSON.stringify(acorn.parse(s,{ecmaVersion:'latest',allowHashBang:true,allowReturnOutsideFunction:true}),strip);
for(const f of ['js/shaders.js','js/app.js','js/shipwright.js','js/route.js','js/battle.js','js/passage.js','js/yard.js','js/sea.js','survey-hulls.js','probe-yards.js','measure-datum.js']){
 console.log(f,p(cp.execSync('git show HEAD:docs/'+f,{maxBuffer:1e8}).toString())===p(fs.readFileSync('docs/'+f,'utf8')));}
