import sys
from playwright.sync_api import sync_playwright
src=open('/Users/augustgweon/Ships/build/staging/r395/scripts/rule_out.js').read()
with sync_playwright() as p:
    b=p.chromium.launch()
    for port in sys.argv[1:]:
        pg=b.new_page(viewport={'width':600,'height':400}); pg.goto(f'http://localhost:{port}/?frozen=1#v=ship',timeout=150000)
        pg.wait_for_function('window.__FRAME_READY===true',timeout=150000)
        print(port, pg.evaluate('(async()=>{const P=[];const say=(a,b,c)=>P.push(a+": "+b+" — "+c);'+src+';return P.join("\\n")+"\\n"+(window.__SUN_REPORT||[]).join("\\n")})()'),flush=True); pg.close()
    b.close()
