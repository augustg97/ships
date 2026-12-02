# r404 proof of A-BTSUN: run the rule alone in the page, on this tree and on HEAD, then with faults injected one at a time.
import sys,re,json
from playwright.sync_api import sync_playwright
A=open('/Users/augustgweon/Ships/Research/audit-hulls.js').read()
i=A.index('  /* ── A-BTSUN'); j=A.index("  /* ── A-GROUND (round 402)")
RULE=A[i:j]
RUN="(a)=>{const P=[];const say=(k,a,b)=>P.push(k+': '+a+' | '+(b||''));const SAVE={B:JSON.stringify(APP.battles),sd:SHIPS_BT.sunDecl,so:SHIPS_BT.btSunOf,sh:SHADERS['BT_LAND_FRAG.frag']};try{eval(a[0]);eval(a[1]);}finally{APP.battles=JSON.parse(SAVE.B);SHIPS_BT.sunDecl=SAVE.sd;SHIPS_BT.btSunOf=SAVE.so;SHADERS['BT_LAND_FRAG.frag']=SAVE.sh;}return P;}"
INJ={
 'none':'',
 'no obliquity drift':"const o=SHIPS_BT.sunDecl;SHIPS_BT.sunDecl=(md,y)=>o(md,2000);",
 'declination off by a season':"const o=SHIPS_BT.sunDecl;SHIPS_BT.sunDecl=(md,y)=>o([((md[0]+2)%12)+1,md[1]],y);",
 'east on +X':"const o=SHIPS_BT.btSunOf;SHIPS_BT.btSunOf=(b,d)=>{const r=o(b,d);r.dir.x=-r.dir.x;return r;};",
 'hour angle sign':"const o=SHIPS_BT.btSunOf;SHIPS_BT.btSunOf=(b,d)=>{const r=o(b,{...d,sun:{...d.sun,h:isFinite(d.sun&&d.sun.h)?24-d.sun.h:d.sun&&d.sun.h}});return r;};",
 'a day without its date':"delete APP.battles.battles.find(b=>b.id==='lepanto').campaign[3].sun;",
 'an hour with no words':"delete APP.battles.battles.find(b=>b.id==='salamis').campaign[5].sun.w;",
 'a fallback with an hour':"APP.battles.battles.find(b=>b.id==='armada').campaign[9].sun.h=10;",
 'no provenance':"delete APP.battles.battles.find(b=>b.id==='myeongnyang').sunProvenance;",
 'old land light':"SHADERS['BT_LAND_FRAG.frag']=SHADERS['BT_LAND_FRAG.frag'].replace(/vec3 L = normalize\\(uSun\\), K =/,'vec3 L = normalize(uSun), Q =');",
}
with sync_playwright() as p:
    b=p.chromium.launch(headless=False,args=['--use-angle=metal'])
    for port in sys.argv[1:]:
        pg=b.new_page(viewport={'width':1200,'height':800}); pg.set_default_timeout(150000)
        pg.goto(f'http://localhost:{port}/index.html?frozen=1#v=ship'); pg.wait_for_function('window.__FRAME_READY===true')
        for k,v in (INJ.items() if port=='8150' else [('none','')]):
            r=pg.evaluate(RUN,[v,RULE]); print(port,k,'->',len(r),r[:2],flush=True)
        pg.close()
    b.close()
