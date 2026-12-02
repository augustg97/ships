# r405 proof of A-BTSUN with the recorded-source check: run the rule alone in the page, on this tree and on HEAD, then with faults injected one at a time.
import sys,re,json
from playwright.sync_api import sync_playwright
A=open('/Users/augustgweon/Ships/Research/audit-hulls.js').read()
i=A.index('  /* ── A-BTSUN'); j=A.index("  /* ── A-GROUND (round 402)")
RULE=A[i:j]
RUN="(a)=>{const P=[];const say=(k,a,b)=>P.push(k+': '+a+' | '+(b||''));const SAVE={B:JSON.stringify(APP.battles),sd:SHIPS_BT.sunDecl,so:SHIPS_BT.btSunOf,sh:SHADERS['BT_LAND_FRAG.frag']};try{eval(a[0]);eval(a[1]);}finally{APP.battles=JSON.parse(SAVE.B);SHIPS_BT.sunDecl=SAVE.sd;SHIPS_BT.btSunOf=SAVE.so;SHADERS['BT_LAND_FRAG.frag']=SAVE.sh;}return P;}"
INJ={
 'none':'',
 'a recorded hour with no source':"delete APP.battles.battles.find(b=>b.id==='armada').campaign[9].sun.src;",
 'a recorded hour with an empty source':"APP.battles.battles.find(b=>b.id==='armada').campaign[3].sun.src='';",
 'r404 Plymouth record (no src)':"const s=APP.battles.battles.find(b=>b.id==='armada').campaign[1].sun; delete s.src;",
 'a contested hour that says nothing':"APP.battles.battles.find(b=>b.id==='armada').campaign[9].sun.contested='';",
 'a fallback with an hour':"APP.battles.battles.find(b=>b.id==='armada').campaign[6].sun.h=10;",
}
with sync_playwright() as p:
    b=p.chromium.launch(headless=False,args=['--use-angle=metal'])
    for port in sys.argv[1:]:
        pg=b.new_page(viewport={'width':1200,'height':800}); pg.set_default_timeout(150000)
        pg.goto(f'http://localhost:{port}/index.html?frozen=1#v=ship'); pg.wait_for_function('window.__FRAME_READY===true')
        for k,v in INJ.items():
            r=pg.evaluate(RUN,[v,RULE]); print(port,k,'->',len(r),r[:2],flush=True)
        pg.close()
    b.close()
