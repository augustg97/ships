#!/usr/bin/env python3
"""build_site.py — the ONLY publication route. web/ -> docs/, with the gate in front of it.

The gate, in order, and each item is here because something like it has silently shipped
broken before:

  1. the research selftests must pass                     (WORKING-RULES §11)
  2. every field the app binds must exist on disk
  3. the shipped raster must still register against named seafloor features — re-read from
     the PNG in docs/, not from the array that made it                     (§8, and TRAPS §A1)
  4. the data files must parse and carry the layers the app expects
  5. the byte budget                                                      (SCOPE §12)
  6. THE STAMP IS WRITTEN BEFORE THE APP FILE IS COPIED. A static host serves stale JSON after
     a successful push and the failure is silent — the app runs perfectly and shows yesterday's
     data.                                                                (WORKING-RULES §6)

Run: python3 build_site.py
"""
from __future__ import annotations

import json
import os, sys
import glob
import re
import shutil
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.join(HERE, "..", "web")
DOCS = os.path.join(HERE, "..", "docs")
RESEARCH = os.path.join(HERE, "..", "Research", "modeling")

# ── THE FIRST-PAINT BUDGET, AND WHY IT MOVED (2026-08-04) ─────────────────────────────
# 8.0 MB was set when the app had three views. It now has four: the Passage puts a full-detail
# hull on a real sea at a real position, and it arrives with a 2048x1024 land mask and an A*
# passage search in route.js, a wave model shared across every view, and the shader that draws
# water as water rather than as colour. The code that does all of that is 1.20 MB of the 8.00;
# the other 6.80 is unchanged raster and field data.
#
# Raised to 8.6, which is the same 0.6 MB of headroom the original figure carried, NOT a licence
# to grow: the level-0 tiles (4.86 MB) and the two month keyframes (1.68 MB) are still 82% of
# first paint and are still where any real saving has to come from. If this needs raising again,
# compress those rather than moving this line a third time.
BUDGET_FIRST_PAINT_MB = 8.6     # level-0 tiles + two month keyframes + app + data
BUDGET_TOTAL_MB = 460.0

# ── WHAT FIRST PAINT DOES NOT PAY FOR (2026-09-08, round 274) ─────────────────────────
# Every data file in docs/data/ is counted at first paint because app.js fetches every one of
# them in loadData(). The one exception is listed here BY NAME, with the function that is the
# only place allowed to fetch it; gate_budget checks that claim against the served app.js, so
# a fetch of the file added anywhere else puts it straight back on the bill.
#   provenance.json — the record's provenance strings (135 of them, 187 KB minified at r274,
#   54% of vessels.json), split out of docs/data/vessels.json by split_provenance() below.
#   Nothing on screen reads them: the part card that once showed them was removed
#   (shipwright.js swSelect), and the audit is their only reader, through APP.loadProvenance().
#   web/data/vessels.json keeps them inline — the source stays one file, so the round scripts
#   and the audit run against web/ see the record whole.
#   about.json — the About text (r402), fetched by openAbout() when it is asked for.
#   port-cards.json — each port's card body, its rows, text and cite (r445: 88 KB of the 138 KB
#   ports.json). The globe needs only a port's name, place, kind and dates to letter it; the
#   body is read when a card opens. split_ports() writes it, APP.loadPortCards() fetches it.
LAZY_DATA = {"provenance.json": "APP.loadProvenance", "about.json": "async function openAbout",
             "port-cards.json": "APP.loadPortCards"}


def log(*a):
    print(*a, flush=True)


def fail(msg):
    log(f"\n  REFUSING TO PUBLISH: {msg}")
    sys.exit(1)


def gate_selftests():
    log("1. research selftests")
    ran = 0
    for fn in sorted(os.listdir(RESEARCH)):
        if not fn.endswith(".py") or fn.startswith("_") or fn == "audit_all.py":
            continue
        r = subprocess.run([sys.executable, fn], cwd=RESEARCH,
                           capture_output=True, text=True)
        ran += 1
        tag = "ok  " if r.returncode == 0 else "FAIL"
        log(f"   {tag} {fn}")
        if r.returncode != 0:
            log(r.stdout[-1500:]); log(r.stderr[-800:])
            fail(f"{fn} selftest failed")
    if ran == 0:
        fail("no research selftests found — the gate would be empty")
    log(f"   {ran} selftests passed")


def gate_fields():
    log("2. fields present")
    tj = os.path.join(WEB, "fields", "tiles.json")
    if not os.path.exists(tj):
        fail("web/fields/tiles.json missing — run build_tiles.py")
    man = json.load(open(tj))
    for lv in man["levels"]:
        d = os.path.join(WEB, "fields", f"z{lv['level']}")
        n = len([f for f in os.listdir(d) if f.endswith(".png")])
        if n != lv["tiles"]:
            fail(f"level {lv['level']}: manifest says {lv['tiles']} tiles, found {n}")
    for m in range(1, 13):
        for kind in ("sea", "wind"):
            p = os.path.join(WEB, "fields", f"{kind}_{m:02d}.png")
            if not os.path.exists(p):
                fail(f"missing monthly field {kind}_{m:02d}.png — "
                     f"a missing month is not a cosmetic gap, the seasonal cycle IS the argument")
    log(f"   {sum(l['tiles'] for l in man['levels'])} tiles, 24 monthly fields")
    return man


# ⚠ THESE TOLERANCES ARE FOR LEVEL 0, WHICH IS AN AREA MEAN OVER ~19.5 km.
# That smoothing is not an error, it is what a level-0 tile IS: the Challenger Deep reads
# -10,873 m on the 2.44 km master and -9,802 m here, and Everest 8,023 m against 6,228 m.
# Asserting the master's peaks against the coarse level fails a correct build — which it did,
# and this comment is why it will not do so again.
#
# What this gate is actually for is POSITION: a half-world longitude roll, a vertical flip, or
# a reduction that cropped the source. All three of those move a place from ocean to land or
# across a hemisphere, and none of them is visible by looking at the globe. So the test is
# whether each named place is the right KIND of place at the right depth ORDER, plus the
# land-fraction check below, which is the one that catches a subtle roll.
REGISTRATION = [
    ("Challenger Deep",       11.3733, 142.5917, -9800, 1400),
    ("Grand Banks",           45.0000, -50.0000,   -58,  140),
    ("Mid-Atlantic Ridge",     0.0000, -24.0000, -3430, 1500),
    ("Everest / High Himalaya", 27.9881, 86.9250,  6228, 1500),
    ("Sargasso (open ocean)",  30.0000, -55.0000, -5300, 1400),
    ("Sahara (interior)",      25.0000,  10.0000,   500,  700),
    ("mid-Pacific",             0.0000, -150.000, -4300, 1500),
    ("Bay of Bengal",          15.0000,  88.0000, -2400, 1800),
]


def gate_registration(man):
    """Re-read named places out of the SHIPPED png. This is the check that catches a half-world
    roll, a vertical flip, or a reduction that quietly cropped the source — all of which have
    happened, and none of which is visible by looking at the globe."""
    log("3. registration, re-read from the shipped raster")
    from PIL import Image
    import numpy as np
    lv = next(l for l in man["levels"] if l["level"] == 0)
    core, sk = man["core"], man["skirt"]
    W, H = lv["w"], lv["h"]
    grid = np.zeros((H, W), dtype=np.float64)
    for ty in range(lv["ny"]):
        for tx in range(lv["nx"]):
            a = np.asarray(Image.open(os.path.join(WEB, "fields", "z0", f"{tx}_{ty}.png")))
            px = a[sk:sk + core, sk:sk + core]
            u16 = px[:, :, 0].astype(np.float64) * 256 + px[:, :, 1]
            grid[ty * core:(ty + 1) * core, tx * core:(tx + 1) * core] = \
                u16 / 65535.0 * 20000.0 - 11000.0
    bad = []
    for name, lat, lon, want, tol in REGISTRATION:
        r = int((90.0 - lat) / 180.0 * H)
        c = int((lon + 180.0) / 360.0 * W)
        got = grid[min(r, H - 1), min(c, W - 1)]
        ok = abs(got - want) <= tol
        log(f"   {'ok  ' if ok else 'FAIL'} {name:20s} {got:8.0f} m (want {want} ± {tol})")
        if not ok:
            bad.append(name)
    if bad:
        fail("registration failed at " + ", ".join(bad))
    lat = 90.0 - (np.arange(H) + 0.5) * (180.0 / H)
    w = np.cos(np.radians(lat))[:, None]
    frac = float(((grid > 0) * w).sum() / (w.sum() * W))
    log(f"   land fraction {frac*100:.2f}% (true 29.2%)")
    if not 0.27 < frac < 0.32:
        fail(f"land fraction {frac:.3f} — the grid is misregistered")


def gate_data():
    log("4. data layers")
    need = {"ports.json": "ports", "vessels.json": "vessels",
            "chapters.json": "chapters", "battles.json": "battles", "about.json": "html"}
    counts = {}
    for fn, key in need.items():
        p = os.path.join(WEB, "data", fn)
        if not os.path.exists(p):
            fail(f"web/data/{fn} missing — run build_data.py")
        d = json.load(open(p))
        if key not in d:
            fail(f"{fn} has no '{key}'")
        counts[fn] = len(d[key])
    # every vessel must carry a polar, or the routing engine has nothing to route with
    ves = json.load(open(os.path.join(WEB, "data", "vessels.json")))["vessels"]
    for v in ves:
        if "polar" not in v or "curve" not in v["polar"]:
            fail(f"vessel {v.get('id')} has no polar — it cannot be routed")
        if not v.get("cite"):
            fail(f"vessel {v.get('id')} has no citation")
    # every battle and chapter must carry a citation. Rule 9: say what is contested.
    for fn, key in (("battles.json", "battles"), ("chapters.json", "chapters")):
        for it in json.load(open(os.path.join(WEB, "data", fn)))[key]:
            if not it.get("cite"):
                fail(f"{fn}: '{it.get('name') or it.get('title')}' has no citation")
    # every vessel carries a plate, every plate an era card names exists, and every plate
    # entry has its file. The card's onerror removes the figure, so a missing image looks
    # like a design choice — corbita/dugout/dhow/cog shipped that way from r43 to r66.
    import re
    plates = json.load(open(os.path.join(WEB, "data", "plates.json")))
    for v in ves:
        if v["id"] not in plates:
            fail(f"vessel {v['id']} has no plate — add it to build/fetch_images.py PLATES")
    m = re.search(r"ERA_PLATE\s*=\s*\{([^}]*)\}",
                  open(os.path.join(WEB, "js", "app.js")).read())
    if not m:
        fail("app.js: ERA_PLATE literal not found — this gate needs re-pointing")
    for slug in re.findall(r":\s*'([a-z0-9-]+)'", m.group(1)):
        if slug not in plates:
            fail(f"era plate '{slug}' has no plates.json entry")
    for slug in plates:
        if not os.path.exists(os.path.join(WEB, "data", "assets", "ships", slug + ".jpg")):
            fail(f"plate '{slug}' is in plates.json but its jpg is missing")
    log(f"   ports {counts['ports.json']} · vessels {len(ves)} · "
        f"chapters {counts['chapters.json']} · battles {counts['battles.json']} · "
        f"plates {len(plates)}")


def gate_budget(man, root=None):
    """⚠ MEASURED ON WHAT IS SERVED, NOT ON THE SOURCE. This gate exists to answer one
    question — what does a visitor pay for first paint — and the answer is whatever docs/
    contains, because that is the directory GitHub Pages serves. Measuring web/ was an exact
    proxy while the two were byte-identical, and stopped being one the moment the published
    copy started being minified. Same budget, same purpose, measured in the right place; run
    against web/ before the copy exists so an early build still gets a reading."""
    log("5. byte budget")
    W = root or WEB
    lv0 = next(l for l in man["levels"] if l["level"] == 0)["bytes"]
    app = sum(os.path.getsize(os.path.join(W, p)) for p in
              ("index.html", "js/app.js", "js/route.js", "js/hull.js", "js/yard.js",
               "js/shipwright.js", "js/battle.js", "js/sea.js", "js/passage.js", "js/shaders.js", "js/three.min.js", "css/styles.css"))
    data = sum(os.path.getsize(os.path.join(W, "data", f))
               for f in os.listdir(os.path.join(W, "data")) if f not in LAZY_DATA)
    lazy = 0
    for f, fn in LAZY_DATA.items():
        fp = os.path.join(W, "data", f)
        if not os.path.exists(fp):
            continue
        lazy += os.path.getsize(fp)
        src = open(os.path.join(W, "js", "app.js"), encoding="utf-8").read()
        ref = "data/" + f
        if src.count(ref) != 1:
            fail(f"{f} is off the first-paint bill but app.js names it {src.count(ref)} times, not once")
        i, j = src.find(fn), src.find(ref)
        if i < 0 or not (0 < j - i < 4000):
            fail(f"{f} is off the first-paint bill but its one fetch is not inside {fn}")
    months = sum(os.path.getsize(os.path.join(W, "fields", f"{k}_{m:02d}.png"))
                 for k in ("sea", "wind") for m in (1, 2))
    first = (lv0 + app + data + months) / 1e6
    total = sum(os.path.getsize(os.path.join(r, f))
                for r, _, fs in os.walk(W) for f in fs) / 1e6
    log(f"   first paint {first:.2f} MB (budget {BUDGET_FIRST_PAINT_MB}; {round((BUDGET_FIRST_PAINT_MB - first) * 1e6):,} bytes under)")   # r409: the margin in bytes
    if lazy:
        log(f"   on demand   {lazy/1e6:.2f} MB ({', '.join(LAZY_DATA)}; fetched by "
            f"{', '.join(LAZY_DATA.values())}, not at first paint)")
    log(f"   total       {total:.1f} MB (budget {BUDGET_TOTAL_MB})")
    if first > BUDGET_FIRST_PAINT_MB:
        fail(f"first paint {first:.2f} MB over budget")
    if total > BUDGET_TOTAL_MB:
        fail(f"total {total:.1f} MB over budget")


PROV_KEY = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")
# r442: a plate reading (topRead, capRead, stationRead: the rows, datum and scale a record was read off a plate with) is audit-only data
# where no app script names its key; it moves whole, as r440's shore probes do. A key the app reads (sheerRead, hoistRead) stays.
READ_KEY = re.compile(r"^[a-z][A-Za-z0-9]*Read$")
# r478: an Action shore patch's record (battle.shore, battle.shores[i]) carries its account as prose: a `note` on the coast field,
# the beach, the marsh, the bed and each pass; the patch's `cite`; `extended`, what each extension moved; and the `probes` the
# audit tests. 60 KB of battles.json, all of it at first paint, and the app reads none of it: battle.js reads a shore's bounds,
# its src files and the numbers its passes leave (check_shore_reads below refuses the build if that changes). Every extension
# of a patch added to it, and r477 left first paint 772 bytes under. The audit is the reader; APP.loadProvenance merges them back.
SHORE_AUDIT_KEYS = ("note", "cite", "extended", "probes")
SHORE_PATH = re.compile(r"(?:^|\.)shores?(?:\[\d+\])?(?:\.|$)")
_APP_WORDS = None


def check_shore_reads():
    """the app must not read what the build moves out of a shore record"""
    pat = re.compile(r"\b(?:sh|shp|shore|shoreSpec|wide|coast|marsh|bed|sediment|raised|beach)\s*\.\s*(" + "|".join(SHORE_AUDIT_KEYS) + r")\b")
    for f in glob.glob(os.path.join(HERE, "..", "web", "js", "*.js")):
        if f.endswith("shaders.js"):
            continue
        for i, line in enumerate(open(f, encoding="utf-8"), 1):
            m = pat.search(line)
            if m:
                fail(f"{os.path.basename(f)}:{i} reads a shore record's {m.group(1)!r}, which the build moves to provenance.json")


def _app_reads(k):
    global _APP_WORDS
    if _APP_WORDS is None:
        js = [f for f in glob.glob(os.path.join(HERE, "..", "web", "js", "*.js")) if not f.endswith("shaders.js")]
        if not js:
            fail("no app scripts to check plate readings against")
        _APP_WORDS = set(re.findall(r"[A-Za-z_$][A-Za-z0-9_$]*", "".join(open(f, encoding="utf-8").read() for f in js)))
    return k in _APP_WORDS


def _prov_walk(o, path, out):
    """collect (path, string) for every key naming a provenance, in record order"""
    if isinstance(o, dict):
        for k, x in o.items():
            if not PROV_KEY.match(k) or k.isdigit():
                if any("rovenance" in kk for kk in _keys_below(x)) or "rovenance" in k:
                    fail(f"provenance path through an ambiguous key {k!r} at {path}")
            if k == "contested" and isinstance(x, str):      # r390: the audit is its only reader too
                out.append((f"{path}.{k}" if path else k, x))
            elif k in SHORE_AUDIT_KEYS and SHORE_PATH.search(path) and (k != "note" and k != "cite" or isinstance(x, str)):
                # r440 moved a shore's probes; r478 every shore record's prose (see SHORE_AUDIT_KEYS), at any depth, in
                # battle.shore AND battle.shores[i] (r440's test ended on "shore", so the shores list kept its probes)
                out.append((f"{path}.{k}", x))
                continue
            elif READ_KEY.match(k) and not isinstance(x, str) and not _app_reads(k):   # r442
                out.append((f"{path}.{k}" if path else k, x))
                continue
            elif "rovenance" in k:
                if not isinstance(x, str):
                    fail(f"{path}.{k} names a provenance but holds a {type(x).__name__}")
                out.append((f"{path}.{k}" if path else k, x))
            _prov_walk(x, f"{path}.{k}" if path else k, out)
    elif isinstance(o, list):
        for i, x in enumerate(o):
            _prov_walk(x, f"{path}[{i}]", out)


def _keys_below(o):
    if isinstance(o, dict):
        for k, x in o.items():
            yield k
            yield from _keys_below(x)
    elif isinstance(o, list):
        for x in o:
            yield from _keys_below(x)


def _prov_merge(v, path, s):
    toks = re.findall(r"[^.\[\]]+", path)
    o = v
    for t in toks[:-1]:
        o = o[int(t)] if isinstance(o, list) else o[t]
    o[toks[-1]] = s


def _num15(o):
    """r418: every number published at the 15 significant digits a double carries. The 16th and 17th
    digits of 48.28333300000003 (Abadan's longitude in ports.json) are the binary's arithmetic, not the
    record's: the source said 48.283333. Over 834 port coordinates that noise was 4.4 KB of first paint,
    6.4 KB across docs/data. The largest change to any value is 4.7e-15 of it (25 nm on a longitude).
    A float with no fraction is published as an integer (24.0 -> 24); JSON.parse reads both as the same
    Number, and docs/ has no reader but the browser. web/data keeps the source's own digits."""
    if isinstance(o, float):
        y = float(f"{o:.15g}")
        return int(y) if y.is_integer() and abs(y) < 1e15 else y
    if isinstance(o, dict):
        return {k: _num15(v) for k, v in o.items()}
    if isinstance(o, list):
        return [_num15(v) for v in o]
    return o


def split_provenance(data_dir):
    """docs/data/vessels.json and battles.json (r399) -> the records without their provenance strings, plus
    docs/data/provenance.json = { <vessel or battle id>: { <path>: <string> } }. Round-tripped."""
    prov, n, nbytes = {}, 0, 0
    for name in ("vessels", "battles"):
        a, b = split_one(os.path.join(data_dir, name + ".json"), name, prov)
        n += a; nbytes += b
    json.dump(prov, open(os.path.join(data_dir, "provenance.json"), "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
    return {"n": n, "bytes": nbytes}


PORT_CARD_FIELDS = ("rows", "text", "cite")


def split_ports(data_dir):
    """docs/data/ports.json -> the ports without their card bodies, plus docs/data/port-cards.json,
    an array parallel to ports: entry i holds port i's rows, text and cite (only those it has).
    Round-tripped: merged back by index, the split file equals the source."""
    fp = os.path.join(data_dir, "ports.json")
    src = json.load(open(fp, encoding="utf-8"))
    rec = json.loads(json.dumps(src))
    cards, nbytes = [], 0
    for p in rec["ports"]:
        c = {k: p.pop(k) for k in PORT_CARD_FIELDS if k in p}
        nbytes += len(json.dumps(c, separators=(",", ":"), ensure_ascii=False).encode("utf-8"))
        cards.append(c)
    back = json.loads(json.dumps(rec))
    for p, c in zip(back["ports"], cards):
        p.update(c)
    if json.dumps(back, sort_keys=True) != json.dumps(src, sort_keys=True):
        fail("port-card split does not round-trip to the source ports.json")
    json.dump(rec, open(fp, "w", encoding="utf-8"), ensure_ascii=False)
    json.dump(cards, open(os.path.join(data_dir, "port-cards.json"), "w", encoding="utf-8"),
              separators=(",", ":"), ensure_ascii=False)
    return {"n": len(cards), "bytes": nbytes}


def split_one(vp, key, into):
    src = json.load(open(vp, encoding="utf-8"))
    rec = json.loads(json.dumps(src))              # a deep copy to strip
    prov, n, nbytes = {}, 0, 0
    for v in rec[key]:
        found = []
        _prov_walk(v, "", found)
        if not found:
            continue
        prov[v["id"]] = {}
        for path, s in found:
            prov[v["id"]][path] = s
            n += 1
            nbytes += len(s.encode("utf-8") if isinstance(s, str) else json.dumps(s, separators=(",", ":"), ensure_ascii=False).encode("utf-8"))
        for path, _ in found:
            toks = re.findall(r"[^.\[\]]+", path)
            o = v
            for t in toks[:-1]:
                o = o[int(t)] if isinstance(o, list) else o[t]
            del o[toks[-1]]
    # the round trip: merged back, the split record is the source, key for key
    back = json.loads(json.dumps(rec))
    by_id = {v["id"]: v for v in back[key]}
    for vid, m in prov.items():
        for path, s in m.items():
            _prov_merge(by_id[vid], path, s)
    if back != src:
        fail("provenance split does not round-trip to the source record")
    if json.dumps(back, sort_keys=True) != json.dumps(src, sort_keys=True):
        fail("provenance split does not round-trip to the source record (serialised)")
    json.dump(rec, open(vp, "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
    if set(prov) & set(into):
        fail(f"an id stands in two records: {sorted(set(prov) & set(into))}")
    into.update(prov)
    return n, nbytes


def strip_glsl(src):
    """GLSL with its comments removed (see the r359 note in stamp_and_copy). A scanner, not a
    regex: a '//' inside a block comment, or a '*/' after a line comment, must not end the
    wrong one. Blank lines left behind are dropped and indentation is kept."""
    out, i, n = [], 0, len(src)
    while i < n:
        if src.startswith("/*", i):
            j = src.find("*/", i + 2)
            j = n if j < 0 else j + 2
            out.append("\n" if "\n" in src[i:j] else " ")
            i = j
        elif src.startswith("//", i):
            j = src.find("\n", i)
            i = n if j < 0 else j
        else:
            out.append(src[i]); i += 1
    lines = [l.rstrip() for l in "".join(out).split("\n")]
    return "\n".join(l for l in lines if l.strip()) + "\n"


def strip_glsl_bundle(js):
    """every value string of the generated window.SHADERS object, comment-stripped; keys and
    the JS around them unchanged"""
    import re
    def sub(m):
        # r400: indentation and runs of spaces go too (4.8 KB of first paint); line ends stay, so a preprocessor line keeps its own
        g = re.sub(r"[ \t]+", " ", strip_glsl(json.loads(m.group(2))))
        return m.group(1) + json.dumps(re.sub(r"\n[ \t]+|[ \t]+\n|\n\n+", "\n", g))
    return re.sub(r'(:\s*)("(?:[^"\\]|\\.)*")', sub, js)


def share_glsl(js):
    """r402: A CHUNK THAT SEVERAL SHADERS INCLUDE IS PUBLISHED ONCE. The bundle holds every shader whole, so the light, the
    shadow, the raster and the ground's cover were in it up to five times (and in the first paint). Runs of whole lines, 240
    bytes or more, that stand in two shaders become a const before the object, and each shader a sum of strings. The page reads
    the same strings: the sums are put together again here and compared before anything is written."""
    S = {m.group(1): json.loads(m.group(2)) for m in re.finditer(r'"([\w.]+)"\s*:\s*("(?:[^"\\]|\\.)*")', js)}
    P = {k: [v] for k, v in S.items()}           # each shader as pieces: a string, or an index into C
    C = []
    while len(C) < 60:
        seen, best = {}, None
        for k, ps in P.items():
            for pi, s in enumerate(ps):
                if isinstance(s, int):
                    continue
                L = s.split("\n")
                for i in range(len(L) - 1):
                    seen.setdefault(L[i] + "\n" + L[i + 1], []).append((k, pi, i, L))
        for pl in seen.values():
            for x in range(len(pl)):
                for y in range(x + 1, min(len(pl), x + 6)):
                    (ka, pa, i, A), (kb, pb, j, B) = pl[x], pl[y]
                    if (ka, pa) == (kb, pb) or (i and j and A[i - 1] == B[j - 1]):
                        continue
                    n = 0
                    while i + n < len(A) and j + n < len(B) and A[i + n] == B[j + n]:
                        n += 1
                    run = "\n".join(A[i:i + n])
                    if len(run) >= 240 and (best is None or len(run) > len(best)):
                        best = run
        if best is None:
            break
        C.append(best)
        for k, ps in P.items():
            out = []
            for s in ps:
                if isinstance(s, int):
                    out.append(s); continue
                bits = s.split(best)
                for n, b in enumerate(bits):
                    if n:
                        out.append(len(C) - 1)
                    if b:
                        out.append(b)
            P[k] = out
    for k, ps in P.items():
        if "".join(C[s] if isinstance(s, int) else s for s in ps) != S[k]:
            fail(f"shaders.js: {k} does not come back from its shared pieces")
    return ("window.SHADERS=(()=>{const c=" + json.dumps(C, separators=(",", ":")) + ";return{\n" +
            ",\n".join(json.dumps(k) + ":" + "+".join(f"c[{s}]" if isinstance(s, int) else json.dumps(s) for s in ps)
                       for k, ps in P.items()) + "\n}})();\n")


def stamp_and_copy():
    """⚠ THE STAMP IS WRITTEN INTO web/ BEFORE web/ IS COPIED TO docs/.
    Doing it the other way round publishes the old stamp with the new data, and the failure is
    completely silent: the site loads, runs, and serves yesterday's fields from cache."""
    log("6. stamp, then copy")
    stamp = str(int(time.time()))
    idx = os.path.join(WEB, "index.html")
    html = open(idx).read()
    import re
    html = re.sub(r'<meta name="data-version"[^>]*>\n?', '', html)
    html = html.replace("</head>", f'<meta name="data-version" content="{stamp}">\n</head>')
    for asset in ("css/styles.css", "js/app.js", "js/route.js", "js/hull.js", "js/yard.js",
                  "js/shipwright.js", "js/battle.js", "js/sea.js", "js/passage.js", "js/shaders.js"):
        html = re.sub(rf'({re.escape(asset)})(\?v=\d+)?', rf'\1?v={stamp}', html)
    open(idx, "w").write(html)
    log(f"   stamp {stamp}")

    if os.path.exists(DOCS):
        shutil.rmtree(DOCS)
    # ⚠ z3 is BUILT but not PUBLISHED. The renderer currently walks the pyramid to level 2
    # (4.9 km/px) and never requests level 3, so shipping it would put 262 MB into the repo
    # that nothing fetches — and the working copy in web/ is regenerable from build_tiles.py
    # in a few minutes. When the detail-patch loader lands, publish it and delete this.
    # r400: a copy by APFS clone shares its blocks with web/, so a build no longer takes 120 MB of a full disk; elsewhere cp fails and copy2 does it
    def clone(src, dst):
        if subprocess.run(["cp", "-cp", src, dst], stderr=subprocess.DEVNULL).returncode:
            shutil.copy2(src, dst)
        return dst
    shutil.copytree(WEB, DOCS, copy_function=clone, ignore=shutil.ignore_patterns("z3"))
    open(os.path.join(DOCS, ".nojekyll"), "w").close()

    # ── MINIFY THE PUBLISHED COPY ONLY ────────────────────────────────────────────────
    # web/ keeps every comment: they are the record of what was tried and why, and several
    # are the only place a hard-won fact is written down. Measured, they are about half the
    # bytes shipped. Comments and indentation only — nothing is renamed, no semicolon is
    # removed — because those are the transformations that break code, and the saving that
    # matters is already here. See build/minify.py for why it is a scanner and not a regex.
    sys.path.insert(0, HERE)
    from minify import minify_js, minify_css
    mb = ma = 0
    for root, _, fs in os.walk(DOCS):
        for f in fs:
            if not f.endswith((".js", ".css")):
                continue
            fp = os.path.join(root, f)
            raw = open(fp, encoding="utf-8").read()
            out = minify_css(raw) if f.endswith(".css") else minify_js(raw)
            open(fp, "w", encoding="utf-8").write(out)
            mb += len(raw.encode()); ma += len(out.encode())
    # r359: THE SHADERS' COMMENTS ARE INSIDE STRINGS. js/shaders.js is the GLSL bundle, one JSON
    # string per shader, so minify_js above keeps every GLSL comment: they are string contents
    # to it. Measured at r359 they were most of the file, and the file is in first paint. GLSL
    # has no string literals, so a comment is any /* … */ or // … outside another comment;
    # each is replaced by a newline when it held one (a preprocessor line must stay on its
    # own line) and by a space otherwise. web/js/shaders.js and web/shaders/*.glsl keep them.
    sp = os.path.join(DOCS, "js", "shaders.js")
    if os.path.exists(sp):
        raw = open(sp, encoding="utf-8").read()
        out = share_glsl(strip_glsl_bundle(raw))
        open(sp, "w", encoding="utf-8").write(out)
        mb += len(raw.encode()); ma += len(out.encode())
        log(f"   shaders.js comments stripped: {len(raw.encode())} -> {len(out.encode())} bytes")
    # r271: the same rule for the page itself. web/index.html keeps its HTML comments (3.3 KB:
    # which script must load before which, and why); docs/ ships the page without them. A
    # conditional comment would be kept; nothing the browser renders or runs is inside an HTML
    # comment. Measured at r271: six headProvenance strings (2,022 bytes) put first paint 1,510
    # bytes over the 8.6 MB line, and the comments were 3,284. The line is not moved.
    ip = os.path.join(DOCS, "index.html")
    raw = open(ip, encoding="utf-8").read()
    out = re.sub(r"<!--(?!\[if).*?-->", "", raw, flags=re.S)
    open(ip, "w", encoding="utf-8").write(out)
    mb += len(raw.encode()); ma += len(out.encode())
    log(f"   minified docs/ {mb/1e6:.2f} MB -> {ma/1e6:.2f} MB "
        f"({100*(mb-ma)/max(1,mb):.0f}% of script and style bytes)")
    # ── SPLIT THE PROVENANCE OUT OF THE PUBLISHED RECORD ─────────────────────────────
    # r274: see LAZY_DATA. The split is a pure function of the source and it is checked here
    # by putting the pieces back together: the merged copy must equal the source exactly, or
    # the build refuses. The path grammar is the audit's own (hull.masts[2].shroudsProvenance),
    # and APP.loadProvenance() in app.js parses the same grammar, so a key that would be
    # ambiguous in it (a dot, a bracket, a purely numeric dict key) refuses the build too.
    check_shore_reads()
    moved = split_provenance(os.path.join(DOCS, "data"))
    log(f"   provenance split: {moved['n']} strings, {moved['bytes']/1e6:.2f} MB, "
        f"out of vessels.json into provenance.json; merged back, equal to the source")
    # r445: the ports' card bodies go the same way (see LAZY_DATA)
    pm = split_ports(os.path.join(DOCS, "data"))
    log(f"   port-card split: {pm['n']} ports, {pm['bytes']/1e6:.3f} MB of rows, text and cite "
        f"out of ports.json into port-cards.json; merged back, equal to the source")
    # ── COMPACT THE PUBLISHED DATA ────────────────────────────────────────────────────
    # r208: the first-paint budget refused at 8.60 against 8.6 with one card row added, and
    # the fat was indentation — web/data/*.json is written pretty-printed so diffs read, and
    # was copied to docs/ as-is. The app only ever JSON.parses it. Same rule as the scripts:
    # web/ keeps the readable form, docs/ ships the compact one. json.load → json.dump is a
    # parse and a re-serialise, so the published value is the source value exactly; the
    # keys, the order and every string are untouched, and ensure_ascii=False keeps the
    # Korean and the diacritics as UTF-8 rather than six-byte escapes.
    jb = ja = 0
    for root, _, fs in os.walk(os.path.join(DOCS, "data")):
        for f in fs:
            if not f.endswith(".json"):
                continue
            fp = os.path.join(root, f)
            raw = open(fp, encoding="utf-8").read()
            out = json.dumps(_num15(json.loads(raw)), separators=(",", ":"), ensure_ascii=False)
            open(fp, "w", encoding="utf-8").write(out)
            jb += len(raw.encode()); ja += len(out.encode())
    log(f"   compacted docs/data {jb/1e6:.2f} MB -> {ja/1e6:.2f} MB "
        f"({100*(jb-ja)/max(1,jb):.0f}% of data bytes)")
    n = sum(len(fs) for _, _, fs in os.walk(DOCS))
    log(f"   docs/ written, {n} files")
    return stamp


def gate_fetch():
    """r374: every request the app makes goes through fetchRetry in app.js. A bare fetch()
    fails a whole terrain level on one ERR_CONNECTION_RESET, the era then routes on the coarser
    coastline, and a frozen voyage frame shows the ship at another point on her track
    (aboard-coast 17.996%, passage-sahul 24.618% in r373). The build refuses a second call."""
    import re
    log("4b. one fetch")
    hits = []
    for f in sorted(os.listdir(os.path.join(WEB, "js"))):
        if not f.endswith(".js") or f in ("three.min.js", "shaders.js"):
            continue
        src = open(os.path.join(WEB, "js", f), encoding="utf-8").read()
        for m in re.finditer(r"(?<![\w.$])fetch\(", src):
            hits.append(f"{f}:{src.count(chr(10), 0, m.start()) + 1}")
    if len(hits) != 1 or not hits[0].startswith("app.js:"):
        fail("every request must go through fetchRetry (app.js); bare fetch( at " + ", ".join(hits))
    log(f"   one fetch call, inside fetchRetry ({hits[0]})")


def main():
    log("build_site.py — the gate\n")
    gate_selftests()
    man = gate_fields()
    gate_registration(man)
    gate_data()
    gate_fetch()
    stamp = stamp_and_copy()
    gate_budget(man, DOCS)          # on the served copy — see the note on gate_budget
    log(f"\nPUBLISHED. data-version {stamp}")
    log("Verify the LIVE stamp after pushing — a successful push is not a successful deploy.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
