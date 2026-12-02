"""r405: the Armada's hours from the primary record (Laughton, State Papers relating to the Defeat of the
Spanish Armada, Navy Records Society 1894, vols 1-2), two event dates moved to the day the record gives,
Myeongnyang's interval. Every replacement asserted. Run from ~/Ships."""
import json, re, sys

P = 'web/data/battles.json'
raw = open(P, encoding='utf-8').read()
D = json.loads(raw)
B = {b['id']: b for b in D['battles']}
A, M = B['armada'], B['myeongnyang']
C = A['campaign']

def day(i, d):
    assert C[i]['d'] == d, (i, C[i]['d'], d)
    return C[i]

L1 = 'Laughton, State Papers relating to the Defeat of the Spanish Armada, vol. 1'
L2 = 'Laughton, State Papers relating to the Defeat of the Spanish Armada, vol. 2'

day(0, '30 July')['sun'] = {'md': [7, 30], 'kind': 'recorded', 'h': 15,
    'w': 'about three of the clock in the afternoon, descried the Spanish fleet',
    'src': 'Howard to Walsyngham, 21 July (Old Style), ' + L1 + ', p. 288'}
d1 = day(1, '31 July')
assert d1['sun']['h'] == 9
d1['sun'] = {'md': [7, 31], 'kind': 'recorded', 'h': 9, 'w': 'at nine of the clock we gave them fight',
    'src': 'Howard to Walsyngham, 21 July (Old Style), ' + L1 + ', p. 288; the Declaration of the Proceeding of the two Fleets, ' + L2 + ', p. 55, has the same hour'}
old = "Nuestra Señora del Rosario is disabled in a collision and taken by Drake that night."
assert d1['t'].endswith(old), d1['t']
d1['t'] = d1['t'][:-len(old)] + ("Nuestra Señora del Rosario loses her foremast and bowsprit in a collision, and in the evening "
    "San Salvador blows up — a powder accident, not gunfire. Howard's relation puts both on this day.")
d2 = day(2, '1 Aug')
old2 = "Both fleets run east up the Channel. San Salvador blows up — a powder accident, not gunfire."
assert d2['t'] == old2, d2['t']
d2['t'] = ("Both fleets run east up the Channel. Drake takes the disabled Rosario and her commander, Don Pedro de Valdes. "
    "The Spaniards abandon the burnt San Salvador, and an English bark takes her into Weymouth.")
day(3, '2 Aug')['sun'] = {'md': [8, 2], 'kind': 'recorded', 'h': 5,
    'w': 'fell in fight with them over against St. Albans, about five of the clock in the morning',
    'src': 'the Declaration of the Proceeding of the two Fleets, enclosed in Howard to Walsyngham, 7 August (Old Style), ' + L2 + ', p. 56'}
day(5, '4 Aug')['sun'] = {'md': [8, 4], 'kind': 'recorded', 'h': 5,
    'w': 'a great fight betwixt both fleets, which continued from five of the clock until ten',
    'src': 'Sir George Carey to Sussex, from Carisbrooke Castle, 25 July (Old Style), ' + L1 + ', pp. 323–324'}
day(7, '6 Aug')['sun'] = {'md': [8, 6], 'kind': 'read', 'h': -1, 'at': 'set',
    'w': 'in the evening the Spanish fleet came near unto Calais and suddenly came to an anchor',
    'src': "Howard's Relation of Proceedings, " + L1 + ', p. 15; Richard Tomson to Walsyngham, 30 July (Old Style), the same, p. 345'}
d8 = day(8, '7 Aug')
assert d8['sun']['h'] == 0.5 and d8['t'].startswith('Just after midnight, eight fireships')
d8['sun'] = {'md': [8, 7], 'kind': 'recorded', 'h': 23.5,
    'w': 'between eleven at night (the Declaration) and about midnight (Howard, Tomson)',
    'src': 'the Declaration of the Proceeding of the two Fleets, ' + L2 + ', p. 57 (“at 11 of the clock at night”); '
           "Howard's Relation, " + L1 + ', p. 15 (“about midnight”); Tomson, the same, pp. 345–346 (“about 12 of the clock at night”)'}
d8['t'] = d8['t'].replace('Just after midnight, eight fireships', 'Between eleven at night and midnight, eight fireships', 1)
d9 = day(9, '8 Aug')
assert d9['t'].startswith('GRAVELINES. Nine hours at musket range')
d9['sun'] = {'md': [8, 8], 'kind': 'recorded', 'h': 9,
    'w': 'about 9 of the clock in the morning we fetched near unto them, being then thwart of Gravelines',
    'src': 'Sir William Wynter to Walsyngham, 1 August (Old Style), ' + L2 + ', p. 10; he gives the fight “from 9 of the clock until six of the clock at night”'}

A['sunProvenance'] = (
    "The dates are New Style, the Gregorian calendar the sun keeps; the English papers are dated Old Style, ten days earlier. "
    "The hours come from the English papers printed by Laughton (Navy Records Society, 1894), and each day's own source is named with it. "
    "A clock hour in 1588 was read from a sundial or a clock set by one, so it is drawn as local sun time. "
    "Six days have a clock hour: the Armada descried at about three in the afternoon of 30 July (Howard); the action off Plymouth from nine "
    "(Howard; the Declaration); Portland from about five in the morning (the Declaration); the Isle of Wight from five until ten (Carey, "
    "watching from Carisbrooke); the fireships between eleven at night (the Declaration) and about midnight (Howard, Tomson), drawn at half past "
    "eleven; Gravelines from nine in the morning until six at night (Wynter). Where a fight has a span, the start is drawn. "
    "The anchoring off Calais is the record's “in the evening”, drawn an hour before sunset as at Salamis. "
    "The other days give no hour and are drawn at 10:00 sun time as a fallback that the card names.")

M0 = M['campaign'][0]
assert M0['d'] == 'The month before'
o1 = 'Five weeks earlier, at Chilcheollyang, the Korean fleet under Won Gyun was destroyed'
o2 = 'Yi Sun-sin, freshly out of prison and reduced to the ranks, is reinstated and finds twelve ships.'
assert M0['t'].startswith(o1) and o2 in M0['t'], M0['t']
M0['t'] = M0['t'].replace(o1, 'On 28 August, two months before the battle, the Korean fleet under Won Gyun was destroyed at Chilcheollyang', 1)
M0['t'] = M0['t'].replace(o2, 'Yi Sun-sin, out of prison since May and serving in the ranks, is reinstated in September and finds twelve ships.', 1)

out = json.dumps(D, ensure_ascii=False, separators=(',', ':'))
if raw.endswith('\n'): out += '\n'
open(P, 'w', encoding='utf-8').write(out)

# battle.js: the chip's tooltip names the day's own source before the battle's account
J = 'web/js/battle.js'
js = open(J, encoding='utf-8').read()
a = "return { hr, dec, dir: new THREE.Vector3(-east, up, north), kind: s.md ? (s.kind || 'fallback') : 'fallback', w: s.w || '' };"
assert js.count(a) == 1
js = js.replace(a, a.replace("w: s.w || '' };", "w: s.w || '', src: s.src || '' };"))
b = "  se.title = BT.spec.sunProvenance || '';"
assert js.count(b) == 1
js = js.replace(b, "  se.title = (SN.src ? 'This hour: ' + SN.src + '.\\n\\n' : '') + (BT.spec.sunProvenance || '');   // r405: the day's own source first")
c = "source), read (the record's words on one scale, sunProvenance), inferred, or fallback (no hour in the record: 10:00, and the card says so)."
assert js.count(c) == 1
js = js.replace(c, c + "\n   A recorded hour names its own source in `src` (r405); the chip's tooltip gives it first.")
open(J, 'w', encoding='utf-8').write(js)

# audit: a recorded hour must name its source
R = 'Research/audit-hulls.js'
au = open(R, encoding='utf-8').read()
e = "          if (s.kind !== 'fallback' && !s.w) bad(b.id + ': an hour with no words', `day ${i}`);"
assert au.count(e) == 1
au = au.replace(e, e + "\n          if (s.kind === 'recorded' && !(typeof s.src === 'string' && s.src.length > 12)) bad(b.id + ': a recorded hour that names no source', `day ${i}`);   // r405")
open(R, 'w', encoding='utf-8').write(au)
open('web/audit-hulls.js', 'w', encoding='utf-8').write(au)

# frames.json note for the night frame
F = 'Research/baselines/frames.json'
fr = open(F, encoding='utf-8').read()
f1 = "THE FIRESHIPS AT HALF PAST MIDNIGHT, 7 August 1588 off Calais (r404)"
assert fr.count(f1) == 1
fr = fr.replace(f1, "THE FIRESHIPS AT HALF PAST ELEVEN AT NIGHT, 7 August 1588 off Calais (r404; the hour from the Declaration and Howard's relation since r405)")
open(F, 'w', encoding='utf-8').write(fr)
print('ok')
