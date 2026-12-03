from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"]); pg = br.new_page(); pg.set_default_timeout(300000)
    for bt, d in (("armada", 10), ("lepanto", 7), ("myeongnyang", 1)):
        pg.goto(f"http://localhost:8149/?frozen=1#v=action&bt={bt}&day={d}", wait_until="load"); pg.wait_for_function("window.__FRAME_READY === true"); pg.wait_for_timeout(1000)
        print(bt, d, pg.evaluate("""() => { const X = SHIPS_BT, B = X.BT, r = {};
          for (const o of [true, false]) { B.soleOld = o; X.btGoDay(B.day); const t0 = performance.now(); for (let i = 0; i < 3; i++) X.btGoDay(B.day); r[o ? 'old' : 'new'] = +((performance.now() - t0) / 3).toFixed(1); } return r; }"""))
    br.close()
