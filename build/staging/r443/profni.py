import json, sys
from playwright.sync_api import sync_playwright
port = sys.argv[1]
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal","--js-flags=--no-turbo-inlining"])
    pg = br.new_page(viewport={"width": 1000, "height": 700}); pg.set_default_timeout(600000)
    pg.goto(f"http://localhost:{port}/?frozen=1#v=action&bt=myeongnyang&day=0", wait_until="load", timeout=150000)
    pg.wait_for_function("window.__FRAME_READY === true", timeout=300000); pg.wait_for_timeout(1500)
    pg.evaluate("() => { SHIPS_BT.btGoDay(3); }")
    cdp = pg.context.new_cdp_session(pg)
    cdp.send("Profiler.enable"); cdp.send("Profiler.setSamplingInterval", {"interval": 100}); cdp.send("Profiler.start")
    print(pg.evaluate("() => { const t0 = performance.now(); for (let k = 0; k < 5; k++) { SHIPS_BT.btGoDay(4); SHIPS_BT.btGoDay(3); } return performance.now() - t0; }"))
    prof = cdp.send("Profiler.stop")["profile"]
    nodes = {n["id"]: n for n in prof["nodes"]}
    dt = {}
    samples, deltas = prof["samples"], prof["timeDeltas"]
    for sid, d in zip(samples, deltas):
        fn = nodes[sid]["callFrame"]; k = fn["functionName"] or "(anon)"
        k += ":" + str(fn["lineNumber"] + 1)
        dt[k] = dt.get(k, 0) + d / 1000
    for k, v in sorted(dt.items(), key=lambda x: -x[1])[:20]: print(f"{v:8.1f} ms  {k}")
    # inclusive by parent chain for named functions
    parent = {}
    for n in prof["nodes"]:
        for c in n.get("children", []): parent[c] = n["id"]
    inc = {}
    for sid, d in zip(samples, deltas):
        seen = set(); x = sid
        while x is not None:
            fn = nodes[x]["callFrame"]["functionName"]
            if fn and fn not in seen: seen.add(fn); inc[fn] = inc.get(fn, 0) + d / 1000
            x = parent.get(x)
    print("inclusive:"); [print(f"{v:8.1f} ms  {k}") for k, v in sorted(inc.items(), key=lambda x: -x[1])[:25]]
    br.close()
