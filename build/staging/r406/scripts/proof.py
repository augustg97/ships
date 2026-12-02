# r406 proof of A-GLOBESUN: the rule alone in the page, on this tree, then with faults planted one at a time in SHADERS.
import sys
from playwright.sync_api import sync_playwright
A=open('/Users/augustgweon/Ships/Research/audit-hulls.js').read()
i=A.index('  /* ── A-GLOBESUN'); j=A.index('  /* ── A-BTSUN')
RULE=A[i:j]
HEAD=open('/Users/augustgweon/Ships/build/staging/r406/FRAG.before.glsl').read()
RUN="(a)=>{const P=[];const say=(k,x,y)=>P.push(k+': '+x+' | '+(y||''));const SAVE={F:SHADERS['FRAG.frag'],L:SHADERS['LAND_FRAG.frag']};try{eval(a[0]);eval(a[1]);}finally{SHADERS['FRAG.frag']=SAVE.F;SHADERS['LAND_FRAG.frag']=SAVE.L;}return P;}"
import json
INJ={
 'none':'',
 "HEAD's FRAG (a grey cosine)":"SHADERS['FRAG.frag']="+json.dumps(HEAD)+";",
 'an #include left unexpanded (the r406 slip)':"SHADERS['FRAG.frag']=SHADERS['FRAG.frag'].replace('precision highp float;','precision highp float;'+String.fromCharCode(10)+'#include '+JSON.stringify('ATMO.chunk.glsl')+'   /* note */');",
 'the cloud warm band back':"SHADERS['FRAG.frag']=SHADERS['FRAG.frag'].replace('vec3 L = normalize(uSun);','vec3 L = normalize(uSun); vec3 q = vec3(1.16, 0.92, 0.78);');",
 'a beam of another strength than LAND_FRAG':"SHADERS['FRAG.frag']=SHADERS['FRAG.frag'].replace('float D = 0.80 *','float D = 0.95 *');",
 'a sky of another colour than LAND_FRAG':"SHADERS['FRAG.frag']=SHADERS['FRAG.frag'].replace('A = 0.26 * vec3(0.80, 0.96, 1.22)','A = 0.26 * vec3(1.0, 1.0, 1.0)');",
 'LAND_FRAG moved alone':"SHADERS['LAND_FRAG.frag']=SHADERS['LAND_FRAG.frag'].replace('col *= 0.80 * lam','col *= 0.70 * lam');",
 'the day term grey again':"SHADERS['FRAG.frag']=SHADERS['FRAG.frag'].replace('col *= mix(vec3(0.32), groundSunC(hSun), day);','col *= mix(0.32, 1.00, day);');",
 'the first cut: no sky, the beam alone (a painted band)':"SHADERS['FRAG.frag']=SHADERS['FRAG.frag'].replace('A = 0.26 * vec3(0.80, 0.96, 1.22)','A = 0.0 * vec3(0.80, 0.96, 1.22)');",
}
with sync_playwright() as p:
    b=p.chromium.launch(headless=False,args=['--use-angle=metal'])
    pg=b.new_page(viewport={'width':1200,'height':800}); pg.set_default_timeout(150000)
    pg.goto(f'http://localhost:{sys.argv[1]}/index.html?frozen=1#v=ship'); pg.wait_for_function('window.__FRAME_READY===true')
    for k,v in INJ.items():
        r=pg.evaluate(RUN,[v,RULE]); print(k,'->',len(r),r[:2],flush=True)
    b.close()
