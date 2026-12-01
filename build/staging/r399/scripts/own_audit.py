import json
from playwright.sync_api import sync_playwright
A=open('tree/audit-hulls.js').read(); x="  const list = (typeof APP !== 'undefined' && (APP.vessels.vessels || APP.vessels)) || [];"
assert A.count(x)==1
A=A.replace(x,"  const list = APP.battles.battles.filter(b=>b.hulls).flatMap(b=>Object.keys(b.hulls).map(k=>({...SHIPS_BT.fleetShip(b,k),id:'own-'+k})));")
with sync_playwright() as p:
    b=p.chromium.launch(headless=False,args=['--use-angle=metal']); pg=b.new_page(viewport={'width':1440,'height':900}); pg.set_default_timeout(580000)
    pg.route('**/audit-hulls.js*',lambda r,q:r.fulfill(body=A,content_type='text/javascript'))
    pg.goto('http://localhost:8151/?frozen=1#v=ship'); pg.wait_for_function('window.__FRAME_READY===true')
    try:
        out=pg.evaluate("async()=>{const s=await(await fetch('/audit-hulls.js')).text();return (0,eval)(s)}")
        json.dump(out['problems'],open('own.json','w'),indent=1); print(len(out['rows']),len(out['problems']))
        for q in out['problems']: print(q['id'],'|',q['rule'],'|',str(q['detail'])[:170])
    except Exception as e: print('THREW',str(e)[:500])
    b.close()
