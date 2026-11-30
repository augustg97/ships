const fs=require('fs');const acorn=require('internal/deps/acorn/acorn/dist/acorn');
const strip=(k,v)=>(k==='start'||k==='end'||k==='raw')?undefined:(typeof v==='bigint'?String(v):(v instanceof RegExp?String(v):v));
for(const f of ['hull','app','shipwright','route','battle','passage','yard','sea']){const p=s=>JSON.stringify(acorn.parse(fs.readFileSync(s,'utf8'),{ecmaVersion:'latest',allowHashBang:true}),strip);
const a=p('/Users/augustgweon/Ships/docs/js/'+f+'.js'),b=p('min/'+f+'.js');console.log(f,a===b,a.length);}
