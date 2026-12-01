import subprocess,os,shutil
S='/Users/augustgweon/Ships/build/staging/r393/'
src=open(S+'hull.new.js',encoding='utf8').read()
INJ=[("tri: the plane wave again","      z += (cornerFan(P, A, B, C) + cornerFan(P, B, C, A) + cornerFan(P, C, A, B)) * slack;","      z += Math.sin((sA * 7.0 + t * 11.0) * Math.PI) * head * 0.012 * slack;"),
("quad: the plane wave again","      z += (cornerFan(P, A, B, D) + cornerFan(P, B, C, A) + cornerFan(P, C, D, B) + cornerFan(P, D, A, C)) * slack;","      z += Math.sin((su * 7.0 + sv * 11.0) * Math.PI) * chord * 0.012 * slack;"),
("square: a plane wave","    z = heldBySpar(z + crease","    z = heldBySpar(z + Math.sin((u * 9.0 + v * 5.0) * Math.PI) * width * 0.012 + crease"),
("tri: seams from the tack","if (footSpar) uvs.push(sA, t); else uvs.push(t, sA);","uvs.push(sA, t);"),
("quad: one coordinate","uvs.push(su, 1 - sv);","uvs.push(su, su);"),
("square: the head off its yard","height * v * SQ_HEAD);   // r393","height * (v + 0.2) * SQ_HEAD);   // r393"),
("square: the leech flat","function leechBow(u, v, width) { return width * 0.022","function leechBow(u, v, width) { return width * 0.0"),
("square: the leech bowed aft","function leechBow(u, v, width) { return width * 0.022","function leechBow(u, v, width) { return width * -0.022"),
("the yard's old taper","[[0, 1], [0.25, 30 / 31], [0.5, 7 / 8], [0.75, 7 / 10], [1, 3 / 7]];   // Steel","[[0, 1], [0.25, 0.856], [0.5, 0.728], [0.75, 0.6], [1, 0.4]];   // Steel")]
d=S+'proofD/'; shutil.rmtree(d,ignore_errors=True); shutil.copytree(S+'docsweb',d)
for f in ('three.min.js','shaders.js'): shutil.copy('/Users/augustgweon/Ships/web/js/'+f,d+'js/'+f)
for n,a,b in INJ:
    assert src.count(a)==1,(n,src.count(a))
    open(d+'js/hull.js','w',encoding='utf8').write(src.replace(a,b))
    print(n,'->',subprocess.run(['nice','node',S+'scripts/node_proof.js',d],capture_output=True,text=True).stdout.split('\n')[0][:230],flush=True)
