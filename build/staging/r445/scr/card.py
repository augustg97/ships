import json, sys
from playwright.sync_api import sync_playwright
port, tag = sys.argv[1], sys.argv[2]
OUT = "/Users/augustgweon/Ships/build/staging/r445/"
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    pg = br.new_page(viewport={"width": 1440, "height": 900}); pg.set_default_timeout(300000)
    pg.goto(f"http://localhost:{port}/index.html?frozen=1#e=4&t=1500&v=sea", wait_until="load", timeout=150000)
    pg.wait_for_function("window.__FRAME_READY === true", timeout=300000)
    pg.wait_for_timeout(1000)
    res = lambda: pg.evaluate("() => performance.getEntriesByType('resource').map(e => e.name).filter(n => /ports|port-cards/.test(n)).map(n => n.split('/').pop())")
    print("before:", res(), flush=True)
    info = pg.evaluate("""() => { const P = APP.ports.ports; const i = 418;
       return { i, name: P[i].name, hasRows: 'rows' in P[i], n: P.length }; }""")
    print("port:", info, flush=True)
    pg.screenshot(path=OUT + f"globe-{tag}.png")
    pg.evaluate(f"async () => {{ await openPort(APP.ports.ports[{info['i']}]); }}")
    pg.wait_for_timeout(800)
    print("after:", res(), flush=True)
    print("card:", pg.evaluate("() => ({ title: document.getElementById('cTitle') && document.getElementById('cTitle').textContent, rows: document.querySelectorAll('#cRows > *, #cRows tr').length, prose: (document.getElementById('cProse')||{}).textContent && document.getElementById('cProse').textContent.slice(0,120), cite: (document.getElementById('cCite')||{}).textContent })"), flush=True)
    pg.screenshot(path=OUT + f"card-{tag}.png")
    # a modern port too
    pg.evaluate("async () => { await openPort(APP.ports.ports[1]); }")
    pg.wait_for_timeout(500)
    print("card2:", pg.evaluate("() => ({ title: document.getElementById('cTitle').textContent, rows: document.querySelectorAll('#cRows > *, #cRows tr').length })"), flush=True)
    pg.screenshot(path=OUT + f"card2-{tag}.png")
    br.close()
