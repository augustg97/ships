p='/Users/augustgweon/Ships/build/build_site.py'; t=open('/Users/augustgweon/Ships/build/staging/r402/head/build_site.py').read()
def rep(a,b):
    global t; assert t.count(a)==1,(t.count(a),a); t=t.replace(a,b)
rep('LAZY_DATA = {"provenance.json": "APP.loadProvenance"}','''#   about.json — the About text (r402), fetched by openAbout() when it is asked for.
LAZY_DATA = {"provenance.json": "APP.loadProvenance", "about.json": "async function openAbout"}''')
rep('def stamp_and_copy():','''def share_glsl(js):
    """r402: A CHUNK THAT SEVERAL SHADERS INCLUDE IS PUBLISHED ONCE. The bundle holds every shader whole, so the light, the
    shadow, the raster and the ground's cover were in it up to five times (and in the first paint). Runs of whole lines, 240
    bytes or more, that stand in two shaders become a const before the object, and each shader a sum of strings. The page reads
    the same strings: the sums are put together again here and compared before anything is written."""
    S = {m.group(1): json.loads(m.group(2)) for m in re.finditer(r'"([\\w.]+)"\\s*:\\s*("(?:[^"\\\\]|\\\\.)*")', js)}
    P = {k: [v] for k, v in S.items()}           # each shader as pieces: a string, or an index into C
    C = []
    while len(C) < 60:
        seen, best = {}, None
        for k, ps in P.items():
            for pi, s in enumerate(ps):
                if isinstance(s, int):
                    continue
                L = s.split("\\n")
                for i in range(len(L) - 1):
                    seen.setdefault(L[i] + "\\n" + L[i + 1], []).append((k, pi, i, L))
        for pl in seen.values():
            for x in range(len(pl)):
                for y in range(x + 1, min(len(pl), x + 6)):
                    (ka, pa, i, A), (kb, pb, j, B) = pl[x], pl[y]
                    if (ka, pa) == (kb, pb) or (i and j and A[i - 1] == B[j - 1]):
                        continue
                    n = 0
                    while i + n < len(A) and j + n < len(B) and A[i + n] == B[j + n]:
                        n += 1
                    run = "\\n".join(A[i:i + n])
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
    return ("window.SHADERS=(()=>{const c=" + json.dumps(C, separators=(",", ":")) + ";return{\\n" +
            ",\\n".join(json.dumps(k) + ":" + "+".join(f"c[{s}]" if isinstance(s, int) else json.dumps(s) for s in ps)
                       for k, ps in P.items()) + "\\n}})();\\n")


def stamp_and_copy():''')
rep('        out = strip_glsl_bundle(raw)\n','        out = share_glsl(strip_glsl_bundle(raw))\n')
open(p,'w').write(t)
