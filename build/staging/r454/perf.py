import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    for q in ('', '&lm=0', '', '&lm=0'):
        pg = br.new_page(viewport={"width": 1440, "height": 900})
        pg.goto(f"http://localhost:8149/?x=1{q}#v=action&bt=armada&day=6&ct=0.244,50.735&cb=190&cd=1200&ch=4", wait_until="load", timeout=150000)
        pg.wait_for_function("window.__FRAME_READY === true", timeout=300000); pg.wait_for_timeout(3000)
        r = pg.evaluate("""() => new Promise(res => { const t = []; let n = 0; const f = (ts) => { t.push(ts); if (++n < 240) requestAnimationFrame(f); else {
            const d = t.slice(1).map((v, i) => v - t[i]).sort((a, b) => a - b); res([d[d.length >> 1], d[Math.floor(d.length * 0.95)], SHIPS_BT.BT.land.geometry.index.count / 3]); } }; requestAnimationFrame(f); })""")
        gl = pg.evaluate("() => { const c = document.createElement('canvas').getContext('webgl'); const e = c.getExtension('WEBGL_debug_renderer_info'); return e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; }")
        print(q or 'new', 'median %.2f ms, p95 %.2f ms, land triangles %d' % tuple(r), gl, flush=True)
        pg.close()
    br.close()
