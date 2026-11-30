import re
R='/Users/augustgweon/Ships/'
def sub(path, pairs):
    t=open(R+path).read()
    for a,b in pairs:
        assert t.count(a)==1,(path,t.count(a),a[:80])
        t=t.replace(a,b)
    open(R+path,'w').write(t)

sub('web/shaders/HULL_FRAG.frag.glsl',[
("uniform int   uRecPortN;\n","uniform vec2  uRecPortV[32];  // r381: each recorded port's sill and head in v, at its own station\nuniform int   uRecPortN;\n"),
("""        if (uTierPortRec[d] > 0.5) {
          along = 0.0;
""","""        if (uTierPortRec[d] > 0.5) {
          /* r381: each port is cut at its own sill and head (uRecPortV). Steel lays the ports off from the
             deck, and a line of constant v is not parallel to the deck. */
"""),
("""            along = max(along, smoothstep(P.x - uRecPortSoft, P.x + uRecPortSoft, u)
                             * smoothstep(P.y + uRecPortSoft, P.y - uRecPortSoft, u));
          }
        }
        port = max(""","""            vec2 V = uRecPortV[i];
            port = max(port, smoothstep(P.x - uRecPortSoft, P.x + uRecPortSoft, u)
                           * smoothstep(P.y + uRecPortSoft, P.y - uRecPortSoft, u)
                           * smoothstep(V.x - 0.007, V.x + 0.007, v) * smoothstep(V.y + 0.007, V.y - 0.007, v));
          }
        } else port = max("""),
])

sub('web/js/hull.js',[
# rows
("""    H = H || hullSurface(S);
    const y0 = H.deck(0.5) + R.sillM, lo = vAtY(S, H, 0.5, y0), hi = vAtY(S, H, 0.5, y0 + R.hM);
    return { lo, hi, port: (lo + hi) / 2, from: 'record' };
  });
}
""","""    H = H || hullSurface(S);
    const r = portRowAt(S, H, R, 0.5);
    return { lo: r.lo, hi: r.hi, port: r.port, from: 'record' };
  });
}
/* ── A RECORDED PORT'S SILL AND HEAD AT ITS OWN STATION (round 381) ──────────────────────
   Steel gives a port's lower sill over the plank of the deck its gun stands on, so a tier of ports runs
   parallel to that deck. r363 turned the record into v at midships and drew every port at that v, and a
   line of constant v is not parallel to the deck: it stood up to 0.12 m off Steel's sill toward the ends.
   deckBelowM is how far the tier's deck lies under H.deck at the side, 0 for a tier on H.deck itself. The
   74's gun deck lies 7 ft 3 in under her upper deck at the side (Folio XIX: 7 ft 2 in to the underside of
   the upper deck's plank and 3 in of plank at the middle line, the gun deck rounding up 6 in and the upper
   deck 8 in), at all three of Steel's stations, so the two decks are parallel and H.deck serves both. */
function portRowAt(S, H, R, u) {
  const y = H.deck(u) - (R.deckBelowM || 0) + R.sillM, lo = vAtY(S, H, u, y), hi = vAtY(S, H, u, y + R.hM);
  return { sill: y, head: y + R.hM, lo, hi, port: (lo + hi) / 2 };
}
"""),
("  const T = (Array.isArray(S.tierPorts) ? S.tierPorts : []).find(t => t && t.foreM > 0 && t.aftM > 0 && t.nSide > 0);",
 "  /* r381: a tier whose figures do not close on the length (aftOpen, with its reason in contested) does not supply it */\n"
 "  const T = (Array.isArray(S.tierPorts) ? S.tierPorts : []).find(t => t && t.foreM > 0 && t.aftM > 0 && t.nSide > 0 && !t.aftOpen);"),
("""      const x0 = perp.fp + R.foreM + k * (R.wM + R.clearM), x1 = x0 + R.wM;
      ports.push({ x: +((x0 + x1) / 2).toFixed(4), u: uAt((x0 + x1) / 2, row.port), uLo: uAt(x0, row.port), uHi: uAt(x1, row.port) });
""","""      const x0 = perp.fp + R.foreM + k * (R.wM + R.clearM), x1 = x0 + R.wM;
      /* r381: the sill and the head at this port's own station; the station and the height are solved together */
      let q = row, u = uAt((x0 + x1) / 2, row.port);
      for (let i = 0; i < 3; i++) { q = portRowAt(S, H, R, u); u = uAt((x0 + x1) / 2, q.port); }
      ports.push({ x: +((x0 + x1) / 2).toFixed(4), x0, x1, u, uLo: uAt(x0, q.port), uHi: uAt(x1, q.port), lo: q.lo, hi: q.hi, v: q.port, sill: q.sill, head: q.head });
"""),
("""    const us = st ? st.ports.slice(0, st.ports.length - cov).map(p => p.u) : Array.from({ length: 26 }, (_, k) => (k + 0.5) / 26);
    for (const u of us) {
""","""    /* r381: a recorded port has its own sill and head; a class tier's are the row's */
    const us = st ? st.ports.slice(0, st.ports.length - cov) : Array.from({ length: 26 }, (_, k) => ({ u: (k + 0.5) / 26, lo: row.lo, hi: row.hi, v }));
    for (const port of us) {
      const u = port.u;
"""),
("      const p = surfacePoint(S, H, u, v);\n      for (const sgn of [-1, 1]) {\n        const bar = new THREE.Mesh(gunBarrelGeometry(len, r), mat);",
 "      const p = surfacePoint(S, H, u, port.v);\n      for (const sgn of [-1, 1]) {\n        const bar = new THREE.Mesh(gunBarrelGeometry(len, r), mat);"),
("const head = surfacePoint(S, H, u, row.hi)[1], sill = surfacePoint(S, H, u, row.lo)[1], yA = head - house.rise;",
 "const head = surfacePoint(S, H, u, port.hi)[1], sill = surfacePoint(S, H, u, port.lo)[1], yA = head - house.rise;"),
("        const xFore = first.x - (S.tierPorts.find(t => t && t.wM) || {}).wM / 2 - 0.10;",
 "        const xFore = first.x0 - 0.10;"),
("    const x0 = surfacePoint(S, H, p.uLo, top.port)[0], x1 = surfacePoint(S, H, p.uHi, top.port)[0];\n    portX.push",
 "    const x0 = surfacePoint(S, H, p.uLo, p.v)[0], x1 = surfacePoint(S, H, p.uHi, p.v)[0];\n    portX.push"),
("st.forEach((t, d) => { if (t) t.ports.forEach(p => list.push(new THREE.Vector4(p.uLo, p.uHi, d, 0))); });",
 "const vs = [];\n                   st.forEach((t, d) => { if (t) t.ports.forEach(p => { list.push(new THREE.Vector4(p.uLo, p.uHi, d, 0)); vs.push(new THREE.Vector2(p.lo, p.hi)); }); });"),
("                   while (list.length < 32) list.push(new THREE.Vector4(0, 0, -1, 0));\n                   return { uRecPort: { value: list.slice(0, 32) }, uRecPortN: { value: n },",
 "                   while (list.length < 32) list.push(new THREE.Vector4(0, 0, -1, 0));\n                   while (vs.length < 32) vs.push(new THREE.Vector2(0, 0));\n                   return { uRecPort: { value: list.slice(0, 32) }, uRecPortV: { value: vs.slice(0, 32) }, uRecPortN: { value: n },"),
])

F=0.3048
import json
p=R+'web/data/vessels.json'; s=open(p).read(); d=json.loads(s)
v=[x for x in d['vessels'] if x['id']=='ship-of-the-line'][0]
old=v['hull']['tierPorts']; assert old[0] is None
r=lambda x: round(x*F,4)
old[0]={
 "deckBelowM": r(7.25), "sillM": r(2+4/12), "hM": r(2.75), "wM": r(3+5/12), "clearM": r(7.5), "foreM": r(18.25), "aftM": r(10+8/12),
 "pitchM": r(10+11/12), "nSide": 14, "aftOpen": True,
 "provenance": "RECORDED, r381: Steel, Elements and Practice of Naval Architecture (1822), Folio XIX (archive.org elementspractice00stee leaf 523; build/staging/r378/dl/leaf523.jpg, 3013 px across the page), the 74's column. The gun deck's ports, between rows R and S: the upperside of the lower sills 2 ft 4 in over the deck's plank; lower sills 7.5 in and upper sills 6 in deep; ports 2 ft 9 in deep and 3 ft 5 in fore and aft; the foreside of the foremost port 18 ft 3 in abaft the foremost perpendicular; 7 ft 6 in 'from port to port', which is the clear space; 28 in number (14 a side). deckBelowM, 7 ft 3 in, is the gun deck under the upper deck at the side: 7 ft 2 in from the gun deck's plank to the underside of the upper deck's plank (rows O-Q) and 3 in of plank at the middle line, the gun deck's beams rounding up 6 in and the upper deck's 8 in. CHECK on the stations: 3 ft 5 in and 7 ft 6 in make 10 ft 11 in from centre to centre, which is the upper deck's pitch (Folio XXXII: 2 ft 10 in and 8 ft 1 in). The foremost gun-deck port's centre stands 18 ft 3 in + 1 ft 8.5 in = 19 ft 11.5 in abaft the perpendicular, and the first two upper-deck ports' centres 14 ft 6 in and 25 ft 5 in, whose middle is 19 ft 11.5 in: every gun-deck port stands midway between two upper-deck ports. CHECK on the height: Folio I puts the lower ports 6 ft 0 in over the water in midships, and these figures put the sill there at 1.83 m.",
 "contested": "THE AFTER PORT. Folio XIX puts the aftside of the after port 10 ft 8 in afore the after perpendicular, and the row then adds up to 174 ft 3 in, where the upper deck's row adds up to 175 ft 6 in and Folio I gives the gun deck 176 ft 0 in. The stations are laid off from the foremost port, on the pitch the two decks share, which puts the after port's aftside 11 ft 11 in afore the after perpendicular (aftOpen: this tier does not supply the length). The gun-deck rows of the other rates do not close on Folio I's lengths either: the 110 is 1 ft 3 in over, the 98 1 ft 2 in short, the 80 2 ft 7 in over, the 64 5 ft 6 in short and the 50 1 ft 2 in short. THE METAL. Folio XIX says 36-pounders; a British 74 of the class carried 32-pounders on the gun deck, and the model draws every gun of both tiers at one class size. THE LIDS. Steel gives the gun-deck ports lids; none is drawn."
}
old[1]['contested']=old[1]['contested'].replace(" The sill is placed over the deck at midships and the port follows the paint band along the length, so it stands 0.04-0.12 m off Steel's 2 ft 0 in toward the ends. The lower tier's ports are NOT recorded: Steel's Folios VII, XX-XXII and XXIII-XXVI give none for the gun deck, and the shader still cuts them every L/26 (a CLASS pattern).",
 " r381: each port's sill and head are laid off from the deck at the port's own station, so the tier runs parallel to the deck. The lower tier's ports are index 0, from Folio XIX.")
assert 'r381' in old[1]['contested']
old[1]['provenance']=old[1]['provenance'].replace(" Index 0, the lower tier, is not recorded: the model draws no gun deck to measure its sill from.","")
new=json.dumps(d,indent=1,ensure_ascii=False)
m=re.match(r'\{\n( +)',s); print('indent',len(m.group(1)))
new=json.dumps(d,indent=len(m.group(1)),ensure_ascii=False)
print('roundtrip same formatting', json.dumps(json.loads(s),indent=len(m.group(1)),ensure_ascii=False).strip()==s.strip())
open(p,'w').write(new+('\n' if s.endswith('\n') else ''))
