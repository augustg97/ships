const fs=require('fs');let src=fs.readFileSync(__dirname+'/r381_probe.js','utf8');src=src.slice(0,src.indexOf('console.log(JSON.stringify(P)'));eval(src+`
const g=X.buildShip(S,{fine:true});g.updateMatrixWorld(true);const T=ctx.THREE;
g.traverse(o=>{if(o.userData.portLids){o.userData.portLids.filter(l=>l.sgn>0).forEach(l=>console.log(JSON.stringify(l)));}
 if(o.userData.solid&&o.geometry.index){const P=o.geometry.attributes.position,I=o.geometry.index;let v=0;const a=new T.Vector3(),b=a.clone(),c=a.clone();for(let i=0;i<I.count;i+=3){a.fromBufferAttribute(P,I.getX(i));b.fromBufferAttribute(P,I.getX(i+1));c.fromBufferAttribute(P,I.getX(i+2));v+=a.dot(b.clone().cross(c))/6}console.log(o.name||o.parent.userData.part&&o.parent.userData.part.key,'vol',v.toFixed(3));}});
`);
