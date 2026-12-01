import sys,time,json; O={q['id']:q.get('campaign') for q in json.load(open('head/battles.json'))['battles']}
from playwright.sync_api import sync_playwright
A=open('tree/audit-hulls.js').read(); i=A.index("  /* ── A-WHOLE (round 399)"); j=A.index("  /* ── A-FETCH (round 397):")
if "fleet" in sys.argv: i=A.index("  /* ── A-FLEET (round 398)")
J="async()=>{const P=[];const say=(a,b,c)=>P.push([a,b,c].join(' | '));"+A[i:j]+";return P}"
M={'ashore':('battles.json','"lon":23.5535,"lat":37.9618','"lon":23.46,"lat":37.9'),'old days':('battles.json',open('tree/data/battles.json').read(),None),'tokens':('battle.js',", fleet: true }"," }"),'no oars':('hull.js',"  if (FINE) buildOars(","  if (FINE && !FLEET) buildOars("),'no weld':('hull.js',"if (FLEET) weldShip(group);",""),'one kind':('battle.js',"(F.ships || [[F.id, F.n]]).map","[[F.id, F.n]].map"),'fluyt':('battles.json','"ships":[["queens-galleon",5]','"ships":[["fluyt",5]'),'short':('battles.json','["nao",7]','["nao",6]'),'flip':('hull.js',"applyMatrix4(M); D.push(v.x, v.y, v.z)","applyMatrix4(M); D.push(v.x * 1.03, v.y, v.z)")}
with sync_playwright() as p:
    b=p.chromium.launch(headless=False,args=['--use-angle=metal'])
    for port in sys.argv[1:]:
        if port=='fleet': continue
        pg=b.new_page(viewport={'width':1440,'height':900}); name=port
        if port in M:
            f,x,y=M[port]; d='data/' if f.endswith('json') else 'js/'; t=open('tree/'+d+f).read(); y=y if y is not None else json.dumps({**json.loads(t),'battles':[{**q,'campaign':O.get(q['id'])} if O.get(q['id']) else q for q in json.loads(t)['battles']]}); assert t.count(x)==1,(port,t.count(x)); t=t.replace(x,y)
            pg.route('**/'+d+f+'*',lambda r,q,t=t,f=f:r.fulfill(body=t,content_type='application/json' if f.endswith('json') else 'text/javascript')); port='8151'
        pg.set_default_timeout(400000); pg.goto(f'http://localhost:{port}/index.html?frozen=1#v=ship&s=dhow')
        for k in range(120):
            time.sleep(1)
            if pg.evaluate('window.__FRAME_READY===true'): break
        t0=time.time()
        try: P=pg.evaluate(J)
        except Exception as e: P=['THREW '+str(e)[:300]]
        print(name,len(P),round(time.time()-t0),'s'); print('\n'.join(P[:8]),flush=True); pg.close()
    b.close()
