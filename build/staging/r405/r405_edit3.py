"""r405 third pass: Medina Sidonia's diary (Calendar of State Papers, Spain (Simancas), vol. 4, ed. Hume, 1899, no. 402,
New Style dates) for the Armada days the English papers leave without an hour, and a `contested` field where the two
sides' hours differ. Every replacement asserted. Run from ~/Ships after r405_edit.py and r405_edit2.py."""
import json

P = 'web/data/battles.json'
raw = open(P, encoding='utf-8').read()
D = json.loads(raw)
A = [b for b in D['battles'] if b['id'] == 'armada'][0]
C = A['campaign']
DI = "Medina Sidonia's diary of the expedition, Calendar of State Papers, Spain (Simancas), vol. 4 (Hume, 1899), no. 402, p. "

def day(i, d, kind_was):
    assert C[i]['d'] == d and C[i]['sun']['kind'] == kind_was, (i, C[i]['d'], C[i]['sun'])
    return C[i]

day(2, '1 Aug', 'fallback')['sun'] = {'md': [8, 1], 'kind': 'recorded', 'h': 11, 'w': "at eleven o'clock",
    'src': "“At eleven o'clock on this day the captain of Oquendo's vice-flagship came and informed the Duke that the ship was foundering”: " + DI + '397'}
day(4, '3 Aug', 'fallback')['sun'] = {'md': [8, 3], 'kind': 'read', 'h': 0, 'at': 'rise', 'w': 'at dawn',
    'src': '“At dawn the enemy was near our rear, the vice-flagship receiving some cannon fire from him”: ' + DI + '398'}
d7 = day(7, '6 Aug', 'read')
d7['sun'] = {'md': [8, 6], 'kind': 'recorded', 'h': 17, 'w': "at five o'clock",
    'src': "“we arrived at four o'clock in the afternoon … At five o'clock the order to drop anchor was given to the whole Armada”: " + DI
           + "399–400. Howard's Relation has “in the evening” (Laughton, vol. 1, p. 15)"}
d8 = day(8, '7 Aug', 'recorded')
d8['sun']['contested'] = ("The Declaration of the Proceeding of the two Fleets says eleven at night; Howard's Relation and Tomson say about "
                          "midnight. The model draws half past eleven.")
d9 = day(9, '8 Aug', 'recorded')
d9['sun']['contested'] = ("Medina Sidonia's diary says the English flagship and most of the fleet attacked the San Martín “at daybreak”, "
                          "and that the attack lasted “until three in the afternoon” (" + DI + "401). Wynter's nine o'clock is the hour "
                          "Howard's own squadron came up, after taking the galleass off Calais; Tomson says the assault began “early on "
                          "Monday morning”. The model draws Wynter's hour.")
day(10, '9 Aug', 'fallback')['sun'] = {'md': [8, 9], 'kind': 'read', 'h': 0, 'at': 'rise', 'w': 'at daybreak',
    'src': "“At two o'clock in the morning the wind blew so strongly that … she began to fall off to leeward towards the Zeeland coast … "
           "At daybreak the N.W. wind fell somewhat, and we discovered the enemy's fleet”: " + DI + '403'}
day(11, '10 Aug', 'fallback')['sun'] = {'md': [8, 10], 'kind': 'read', 'h': 15, 'w': 'in the afternoon',
    'src': '“In the afternoon the violence of the wind abated, and the enemy came under full sail towards our rearguard”: ' + DI + '404'}
day(12, '12 Aug', 'fallback')['sun'] = {'md': [8, 12], 'kind': 'read', 'h': 0, 'at': 'rise', 'w': 'at dawn',
    'src': "“On Friday, the 12th, at dawn, the enemy's fleet was quite close to us … the enemy fell astern and sailed towards England "
           "until we lost sight of him”: " + DI + '404'}

A['sunProvenance'] = (
    "The dates are New Style, the Gregorian calendar the sun keeps. The English papers (Laughton, State Papers relating to the Defeat "
    "of the Spanish Armada, Navy Records Society, 1894) are dated Old Style, ten days earlier; Medina Sidonia's diary (Calendar of State "
    "Papers, Spain (Simancas), vol. 4, no. 402) is dated New Style. Each day's own source is named with its hour. A clock hour in 1588 was "
    "read from a sundial or a clock set by one, so it is drawn as local sun time. Where a fight has a span, its start is drawn. "
    "The record's words are read on one scale: dawn and daybreak are sunrise, afternoon is 15:00. "
    "Seven days have a clock hour: the Armada descried at about three in the afternoon of 30 July (Howard); the action off Plymouth from "
    "nine (Howard, the Declaration); San Salvador reported foundering at eleven on 1 August (the diary); Portland from about five in the "
    "morning (the Declaration); the Isle of Wight from five until ten (Carey, watching from Carisbrooke); the anchors dropped off Calais at "
    "five in the afternoon (the diary); the fireships at eleven (the Declaration) or about midnight (Howard, Tomson), drawn at half past "
    "eleven. Gravelines is drawn at nine, Wynter's hour, and is contested: the diary has the attack begin at daybreak. "
    "Five days are read from the diary's words. 5 August, a day of calm with no action, gives no hour and is drawn at 10:00 as a fallback "
    "that the card names.")

out = json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ('\n' if raw.endswith('\n') else '')
open(P, 'w', encoding='utf-8').write(out)

J = 'web/js/battle.js'
js = open(J, encoding='utf-8').read()
a = "w: s.w || '', src: s.src || '' };"
assert js.count(a) == 1
js = js.replace(a, "w: s.w || '', src: s.src || '', contested: s.contested || '' };")
b = "clock + ' sun time, ' + (SN.kind === 'inferred' ? 'inferred: ' : '') + SN.w) + ' · ' + at;"
assert js.count(b) == 1
js = js.replace(b, "clock + ' sun time, ' + (SN.kind === 'inferred' ? 'inferred: ' : '') + SN.w + (SN.contested ? ' (contested)' : '')) + ' · ' + at;")
c = "  se.title = (SN.src ? 'This hour: ' + SN.src + '.\\n\\n' : '') + (BT.spec.sunProvenance || '');"
assert js.count(c) == 1, 'title'
js = js.replace(c, "  se.title = (SN.contested ? 'Contested: ' + SN.contested + '\\n\\n' : '') + (SN.src ? 'This hour: ' + SN.src + '.\\n\\n' : '') + (BT.spec.sunProvenance || '');")
d = "   A recorded hour names its own source in `src` (r405); the chip's tooltip gives it first."
assert js.count(d) == 1
js = js.replace(d, "   A recorded hour names its own source in `src` (r405); the chip's tooltip gives it first. Where the sources disagree on the hour,\n"
                   "   `contested` says how, and the chip says \"(contested)\".")
open(J, 'w', encoding='utf-8').write(js)

R = 'Research/audit-hulls.js'
au = open(R, encoding='utf-8').read()
e = "          if (s.kind === 'recorded' && !(typeof s.src === 'string' && s.src.length > 12)) bad(b.id + ': a recorded hour that names no source', `day ${i}`);   // r405"
assert au.count(e) == 1
au = au.replace(e, e + "\n          if ('contested' in s && !(typeof s.contested === 'string' && s.contested.length > 12)) bad(b.id + ': a contested hour that does not say how', `day ${i}`);   // r405")
open(R, 'w', encoding='utf-8').write(au)
open('web/audit-hulls.js', 'w', encoding='utf-8').write(au)
print('ok')
