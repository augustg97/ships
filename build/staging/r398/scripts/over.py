import sys,time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(headless=False,args=['--use-angle=metal'])
    for port in sys.argv[1:]:
        pg=b.new_page(viewport={'width':900,'height':600}); pg.set_default_timeout(150000)
        pg.goto(f'http://localhost:{port}/index.html?frozen=1#v=action&bt=armada&day=9')
        for i in range(60):
            time.sleep(1)
            if pg.evaluate('window.__FRAME_READY===true'): break
        print(port); print('\n'.join(x for x in pg.evaluate(open('scripts/over.js').read()) if 'pairs 0' not in x or 'dry 0' not in x),flush=True); pg.close()
    b.close()
