import json, sys
from playwright.sync_api import sync_playwright
plant = ''
port = sys.argv[1] if len(sys.argv) > 1 else "8149"; pre = ""
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    try:
        pg = br.new_page(viewport={"width": 1440, "height": 900}); pg.set_default_timeout(3000000); pg.on("crash", lambda: print("PAGE CRASH", file=sys.stderr, flush=True)); pg.on("console", lambda m: print("console", m.type, m.text[:300], file=sys.stderr, flush=True) if m.type in ("error","warning") else None); pg.on("close", lambda: print("PAGE CLOSE", file=sys.stderr, flush=True))
        pg.goto("http://localhost:"+port+"/?frozen=1#v=ship", wait_until="load", timeout=150000)
        pg.wait_for_function("window.__FRAME_READY === true", timeout=300000)
        if pre: print('PRE', pg.evaluate(pre), file=sys.stderr, flush=True)
        if plant: pg.evaluate(f"() => {{ window.{plant} = true; }}")
        out = pg.evaluate("async () => { const s = await (await fetch('/audit-hulls.js', {cache: 'no-store'})).text(); return (0, eval)(s); }")
        print("SHORES", json.dumps(pg.evaluate("() => window.__SHORES || null")), file=sys.stderr, flush=True)
    finally:
        br.close()
print(json.dumps(out.get("problems", []), indent=1, ensure_ascii=False))
print(f"checked {len(out.get('rows', []))} hulls, {len(out.get('problems', []))} problems", file=sys.stderr)
