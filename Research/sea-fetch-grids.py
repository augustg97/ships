"""r429 (Research/sea-fetch.py reads these): dump each battle's shore grids as the app holds them (fine + wide, decoded, basins closed) for the fetch/depth walk."""
import json, sys, base64
from playwright.sync_api import sync_playwright
port = sys.argv[1]; ids = sys.argv[2].split(',')
with sync_playwright() as pw:
    br = pw.chromium.launch(headless=False, args=["--use-angle=metal"])
    try:
        for bid in ids:
            pg = br.new_page(viewport={"width": 1000, "height": 700}); pg.set_default_timeout(600000)
            pg.goto(f"http://localhost:{port}/?frozen=1#v=action&bt={bid}&day=0", wait_until="load", timeout=150000)
            pg.wait_for_function("window.__FRAME_READY === true", timeout=300000)
            # r450: day 0 may be drawn on another of the battle's patches (shores, btShoreOf); the fetch reads the battle's own
            pg.evaluate("() => { if (BT.shoreSpec !== BT.spec.shore) SHIPS_BT.btShoreLoad(BT.spec); }")
            pg.wait_for_function(f"BT.shoreReady && BT.shoreFor === '{bid}' && BT.shoreGrid && BT.shoreSpec === BT.spec.shore", timeout=120000)
            out = pg.evaluate("""() => { const b64 = G => { const u = new Uint8Array(G.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
              return { fine: { W: BT.shoreW, H: BT.shoreH, B: BT.shoreB, g: b64(BT.shoreGrid) },
                       wide: BT.wideGrid ? { W: BT.wideW, H: BT.wideH, B: BT.wideB, g: b64(BT.wideGrid) } : null,
                       probe: [BT.tide, btShoreElev(BT.shoreB.lon0 * 0.5 + BT.shoreB.lon1 * 0.5, BT.shoreB.lat0 * 0.5 + BT.shoreB.lat1 * 0.5)] }; }""")
            json.dump(out, open(f"{sys.argv[3] if len(sys.argv) > 3 else '.'}/grid_{bid}.json", "w"))
            print(bid, out['fine']['W'], out['fine']['H'], out['wide'] and (out['wide']['W'], out['wide']['H']), out['probe'], flush=True)
            pg.close()
    finally:
        br.close()
