# Runs the audit's scene rules alone (A-SHADOW the scenes, the water, A-SHORE-ONE) in a page of each tree.
import sys, time
from playwright.sync_api import sync_playwright
s=open('/Users/augustgweon/Ships/Research/audit-hulls.js').read()
i=s.index('  /* A-SHADOW, the scenes (round 395)'); j=s.index('  /* ── A-SKY (round 394)')
js='(async()=>{const problems=[];const say=(a,b,c)=>problems.push([a,b,c].join(" | "));window.__SUN_REPORT=[];\n'+s[i:j]+'\nreturn [problems,window.__SUN_REPORT];})()'
with sync_playwright() as p:
    b=p.chromium.launch(headless=True)
    for port in sys.argv[1:]:
        pg=b.new_page(viewport={'width':600,'height':400}); pg.goto(f'http://localhost:{port}/index.html?frozen=1#v=ship&s=dhow')
        for k in range(75):
            time.sleep(2)
            if pg.evaluate("window.__FRAME_READY===true && typeof SW!=='undefined' && !!SW.ground && !!SW.key"): break
        pg.set_default_timeout(120000)
        P,R=pg.evaluate(js); print(port,len(P),'problems',R); [print('   ',x) for x in P]; pg.close()
    b.close()
