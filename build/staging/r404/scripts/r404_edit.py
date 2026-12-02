#!/usr/bin/env python3
"""r404: the battles' hour. Usage: r404_edit.py <web root>. Every replacement is asserted; re-runnable on a fresh copy."""
import sys, json, re
W = sys.argv[1].rstrip('/') + '/'

def rep(path, old, new, n=1):
    s = open(W + path).read()
    c = s.count(old)
    assert c == n, f'{path}: {c} matches for {old[:70]!r}'
    open(W + path, 'w').write(s.replace(old, new))

# ── 1. THE DATA: each campaign day's calendar date (Gregorian, the calendar the sun keeps) and its hour ──
R, F = 'read', 'fallback'
def S(md, kind=F, h=None, at=None, w=None):
    o = {'md': md, 'kind': kind}
    if h is not None: o['h'] = h
    if at: o['at'] = at
    if w: o['w'] = w
    return o
SUN = {
 'armada': [S([7, 30]), S([7, 31], 'recorded', 9, w='about nine in the morning'), S([8, 1]), S([8, 2]), S([8, 3]), S([8, 4]), S([8, 5]), S([8, 6]),
            S([8, 7], 'recorded', 0.5, w='just after midnight'), S([8, 8]), S([8, 9]), S([8, 10]), S([8, 12])],
 'salamis': [S([9, 14]), S([9, 20], R, 22, w='at night'), S([9, 20], R, 0.3, 'set', 'dusk'), S([9, 21], R, 2, w='in darkness'),
             S([9, 21], R, 0, 'rise', 'dawn'), S([9, 21], R, 9.5, w='mid-morning, when the sea breeze comes in'), S([9, 21], R, 14.5, w='afternoon'),
             S([9, 21], R, -1, 'set', 'evening'), S([9, 24])],
 'lepanto': [S([9, 26]), S([10, 7]), S([10, 15]), S([10, 16]), S([10, 17], R, 0, 'rise', 'dawn'), S([10, 17], R, 9.5, w='mid-morning'),
             S([10, 17], R, 12, w='noon'), S([10, 17], R, 13.5, w='early afternoon'), S([10, 17], R, 15, w='afternoon'),
             S([10, 17], R, 16.5, w='late afternoon'), S([10, 17], R, -0.75, 'set', 'evening')],
 'myeongnyang': [S([9, 26]), S([10, 25]), S([10, 26], R, 0, 'rise', 'dawn'), S([10, 26], R, 9.5, w='mid-morning'), S([10, 26], R, 11.5, w='toward noon'),
                 S([10, 26], R, 12, w='about midday'), S([10, 26], 'inferred', 15, w='the ebb at full strength, three hours after the midday turn'),
                 S([10, 26], R, 0, 'dark', 'nightfall')],
}
PROV = {
 'armada': "The dates are the record's own, New Style, which is the Gregorian calendar the sun keeps. Two hours are recorded: the action off Plymouth began about nine in the morning (Howard's relation, as the Effingham Local History Group's account gives it), and the fireships came down just after midnight. The other days give no hour, and are drawn at 10:00 sun time as a fallback that the card names. Gravelines is one of them: the record gives nine hours of fighting and no start.",
 'salamis': "The day is not known closer than 'late September' (Julian), which is about 20 to 23 September in the Gregorian calendar the sun keeps; the battle is drawn on the 21st. A week's error moves sunrise by under ten minutes. The hours are the record's words (Herodotus 8.83, Aeschylus, Persians 386, Plutarch, Themistocles 14) read on one scale: dawn is sunrise, mid-morning 09:30, afternoon 14:30, evening an hour before sunset, dusk just after it.",
 'lepanto': "The record's dates are Julian; the sun is placed on the Gregorian date, ten days later (7 October is 17 October). The hours are the record's words read on one scale: dawn is sunrise, mid-morning 09:30, noon 12:00, early afternoon 13:30, afternoon 15:00, late afternoon 16:30, evening 45 minutes before sunset. The days before the battle give no hour and are drawn at 10:00 sun time as a fallback.",
 'myeongnyang': "Dates are Gregorian. The hours are the diary's words read on one scale: dawn is sunrise, mid-morning 09:30, toward noon 11:30, about midday 12:00, nightfall the sun 6 degrees under. The ebb's hour is inferred: a tidal stream runs strongest about three hours after it turns, and the record has it turn about midday. The days before give no hour and are drawn at 10:00 sun time as a fallback.",
}
bj = json.load(open(W + 'data/battles.json'))
for b in bj['battles']:
    if b['id'] not in SUN: continue
    C = b['campaign']; assert len(C) == len(SUN[b['id']]), b['id']
    for d, s in zip(C, SUN[b['id']]): d['sun'] = s
    b['sunProvenance'] = PROV[b['id']]
json.dump(bj, open(W + 'data/battles.json', 'w'), ensure_ascii=False, separators=(',', ':'))

# ── 2. battle.js: one sun vector, placed by the day and the hour ──
B = 'js/battle.js'
rep(B, "  const SUN = new THREE.Vector3(0.5, 0.72, 0.42).normalize();\n",
    "  /* r404: one vector for the sky, the water, the land and the key, set by each day's date and hour (btSunOf). It was\n"
    "     (0.5, 0.72, 0.42) in four copies, and in this frame (+X west, +Z north) that is a sun 48 degrees up in the north-west. */\n"
    "  const SUN = BT.sunDir;\n")
rep(B, "  BT.scene.add(new THREE.HemisphereLight(0x9dc2d8, 0x1e2a30, 1.15));\n",
    "  BT.hemi = new THREE.HemisphereLight(0x9dc2d8, 0x1e2a30, 1.15); BT.scene.add(BT.hemi);\n")
rep(B, "BT.scene.add(sun.target); BT.sunDir = SUN;", "BT.scene.add(sun.target);")
rep(B, "    uniforms: { uSun: { value: new THREE.Vector3(0.5, 0.72, 0.42).normalize() },\n                uCam:",
    "    uniforms: { uSun: { value: BT.sunDir },\n                uCam:")
rep(B, "              uSun: { value: new THREE.Vector3(0.5, 0.72, 0.42).normalize() },\n              uCam:",
    "              uSun: { value: BT.sunDir },\n              uCam:")
rep(B, "  curMs: 0, curTo: 0, anc: [], way: 0, over: new THREE.Vector2(),\n};",
    "  curMs: 0, curTo: 0, anc: [], way: 0, over: new THREE.Vector2(),\n"
    "  sunDir: new THREE.Vector3(0.5, 0.72, 0.42).normalize(), keyDir: new THREE.Vector3(0.5, 0.72, 0.42).normalize(), hemi: null, sunK: 1, skyK: 1, tint: new THREE.Vector3(1, 1, 1),\n};")
rep(B, "  window.SHIPS_HULL.fitSun(BT.sun, BT.sunDir, new THREE.Vector3(0, 12, 0)", "  window.SHIPS_HULL.fitSun(BT.sun, BT.keyDir, new THREE.Vector3(0, 12, 0)")
rep(B, "  window.SHIPS_HULL.setLight(BT.sunDir);   // r394", "  window.SHIPS_HULL.setLight(BT.keyDir, null, BT.sunK, BT.skyK, BT.tint);   // r394; r404 the hour's key, strength and colour")
rep(B, "  document.getElementById('btText').textContent = d.t;\n",
    "  document.getElementById('btText').textContent = d.t;\n"
    "  /* r404: the day's sun, from its date and hour (battles.json `sun`, sunProvenance); the card says where the hour came from */\n"
    "  const SN = btSunOf(BT.spec, d); btSunRig(SN.dir);\n"
    "  const el = Math.asin(SN.dir.y) * 180 / Math.PI, az = (Math.atan2(-SN.dir.x, SN.dir.z) * 180 / Math.PI + 360) % 360;\n"
    "  const mins = Math.round((((SN.hr % 24) + 24) % 24) * 12) * 5 % 1440, clock = String(mins / 60 | 0).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');\n"
    "  const at = el > 0.5 ? 'sun ' + Math.round(el) + '° up in the ' + CARD[Math.round(az / 22.5) % 16] : el > -0.5 ? 'sun on the horizon' : 'sun ' + Math.round(-el) + '° under the horizon';\n"
    "  const se = document.getElementById('btSun');\n"
    "  se.textContent = (SN.kind === 'fallback' ? 'hour not recorded, drawn at ' + clock : clock + ' sun time, ' + (SN.kind === 'inferred' ? 'inferred: ' : '') + SN.w) + ' · ' + at;\n"
    "  se.title = BT.spec.sunProvenance || '';\n")
rep(B, "/* negative years are years BC — the same convention the vessel records use */\n",
    """/* ── THE DAY'S SUN, AT ITS HOUR (round 404) ─────────────────────────────────────────────────────────────────────────────
   Every day of every battle had one sun, 48 degrees up in the north-west, at a midnight fireship attack as at Lepanto's noon. Each campaign
   day now carries its date in the Gregorian calendar (`sun.md`, the calendar the sun keeps) and its hour: a number of hours of local sun
   time, or an event (`at`: rise, set, light, dark) and hours after it. `kind` says where it came from: recorded (a clock time in a
   source), read (the record's words on one scale, sunProvenance), inferred, or fallback (no hour in the record: 10:00, and the card says so).
   The sun's declination is from the day of the year and the obliquity of that century; its height and bearing from the latitude and the
   hour angle. The frame is +X west, +Z north. */
const BT_FALLBACK_H = 10;
const SUN_AT = { rise: [-0.833, 0], set: [-0.833, 1], light: [-6, 0], dark: [-6, 1] };
function sunDecl(md, year) {
  const N = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334][md[0] - 1] + md[1] - 1, r = Math.PI / 180;
  const eps = (23.4393 - 0.0130042 * (year - 2000) / 100) * r;   // the obliquity's secular term
  return -Math.asin(Math.sin(eps) * Math.cos(0.98565 * r * (N + 10) + 1.914 * r * Math.sin(0.98565 * r * (N - 2))));
}
function sunEvent(phi, dec, h0, pm) {
  const c = (Math.sin(h0) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec));
  if (Math.abs(c) > 1) return BT_FALLBACK_H;
  const H = Math.acos(c) * 12 / Math.PI; return pm ? 12 + H : 12 - H;
}
function btSunOf(b, d) {
  const s = d.sun || {}, r = Math.PI / 180, phi = (isFinite(d.lat) ? d.lat : b.lat) * r, dec = sunDecl(s.md || [6, 21], b.year);
  let hr = isFinite(s.h) ? s.h : BT_FALLBACK_H;
  if (s.at && SUN_AT[s.at]) hr = sunEvent(phi, dec, SUN_AT[s.at][0] * r, SUN_AT[s.at][1]) + (s.h || 0);
  const H = (hr - 12) * Math.PI / 12;
  const east = -Math.cos(dec) * Math.sin(H), north = Math.cos(phi) * Math.sin(dec) - Math.sin(phi) * Math.cos(dec) * Math.cos(H);
  const up = Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H);
  return { hr, dec, dir: new THREE.Vector3(-east, up, north), kind: s.md ? (s.kind || 'fallback') : 'fallback', w: s.w || '' };
}
/* the lamps by the sun's height: the close-up's law (passage.js sunRig), at this scene's strengths */
function btSunRig(L) {
  const P = window.SHIPS_PSG, n = P.moonlit(L.y);
  BT.sunDir.copy(L);
  BT.keyDir.set(L.x, Math.max(L.y, 0.06 + 0.04 * n), L.z).normalize();
  if (!BT.sun) return;
  BT.sun.position.copy(BT.keyDir).multiplyScalar(800);
  BT.sunK = P.keyK(L.y); BT.sun.intensity = 1.5 * BT.sunK;
  BT.skyK = 1 + (0.55 / 1.55 - 1) * n; BT.hemi.intensity = 1.15 * BT.skyK;
  BT.tint.fromArray(P.sunTint(L.y).map((x) => x + (1 - x) * n));
  BT.sun.color.set(0xfff0d6).multiply(new THREE.Color().setRGB(BT.tint.x, BT.tint.y, BT.tint.z));
}

/* negative years are years BC — the same convention the vessel records use */
""")
rep(B, "window.SHIPS_BT = { closeBasins, btOpen,", "window.SHIPS_BT = { btSunOf, sunDecl, closeBasins, btOpen,")

# ── 3. the card ──
rep('index.html', '      <span class="rng" id="btRange"></span>\n', '      <span class="rng" id="btRange"></span>\n      <span class="rng" id="btSun"></span>\n')

# ── 4. the Action's land under the same law as the close-up's ──
L = 'shaders/BT_LAND_FRAG.frag.glsl'
rep(L, """  /* lit by the Action's sun and its overcast sky — a fixed ambient, a real lambert */
  float lam = clamp(dot(nrm, normalize(uSun)), 0.0, 1.0);
  col *= (0.46 + 0.72 * lam);

  col = pow(mix(pow(col, vec3(2.2)), skyClear(0.0), haze(dist)), vec3(0.4545));""",
"""  /* lit by the Action's sun and its sky. r404: by the close-up's law (LAND_FRAG): the key's share falls with the sun's height and takes its
     colour, the moon's comes from where the rig has it, and the air between is the sky toward that sun. At the old 48 degrees nothing moves. */
  vec3 L = normalize(uSun), K = normalize(vec3(L.x, max(L.y, 0.06 + 0.04 * moonlit(L.y)), L.z));
  float lam = clamp(dot(nrm, K), 0.0, 1.0) * min(1.0, 0.35 + 1.5 * max(L.y, 0.0));
  col *= 0.46 + 0.72 * lam * mix(sunTint(L.y), vec3(1.0), moonlit(L.y));

  col = pow(mix(pow(col, vec3(2.2)) * atmoBright(uSun), skyLit(0.0, dot(normalize(vP - uCam), L), L) * atmoBright(uSun), haze(dist)), vec3(0.4545));""")
print('r404 edit: ok')
