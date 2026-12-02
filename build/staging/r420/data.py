import json
P = 'web/data/battles.json'
D = json.load(open(P)); bs = D['battles']
b = next(x for x in bs if x['id'] == 'myeongnyang')
C = {d['d']: d for d in b['campaign']}
def sub(obj, key, a, bb):
    s = obj[key]; assert s.count(a) == 1, (key, a[:50], s.count(a)); obj[key] = s.replace(a, bb)

sub(b, 'text', "Thirteen ships against a fleet, in a strait 293 metres wide with an 11.5-knot tide running through it that reverses every three hours. The water did most of the work.",
 "On 26 October 1597 thirteen Korean panokseon under Yi Sun-sin held the Myeongnyang Strait, called Uldolmok, the channel between Jindo and the Haenam peninsula, against a Japanese fleet of about 133 warships. The strait is 293 metres wide at its neck. The tide runs through it north-west on the flood and south-east on the ebb, each for about six hours. By the Korea Hydrographic and Oceanographic Agency's hindcast of the day, the flood began about 06:30, ran at 4.0 m/s (7.8 knots) through the neck at 10:10 and turned at 12:21, and the ebb ran at 2.7 m/s (5.2 knots) at 14:40, all in Korean Standard Time. The Japanese came through the neck on the flood. The Korean line lay at anchor in the basin north of it, where the same water runs at about a third of that rate, and attacked on the ebb.")
rows = b['rows']; i = [r[0] for r in rows].index('Current')
assert rows[i][1] == "11.5 knots at high tide, reversing about every 3 hours"
rows[i][1] = "At the neck on the battle day: flood 4.0 m/s (7.8 kn) at 10:10, ebb 2.7 m/s (5.2 kn) at 14:40 KST, KHOA hindcast; each stream runs about 6 hours"
m = C['The month before']
sub(m, 't', "with a tidal race through it that reverses about every three hours.", "with a tidal stream through it that runs about six hours each way and reaches 5 m/s (ten knots) at spring tides.")
d25 = C['25 October']
sub(d25, 't', "where the race runs ten knots and more,", "where the stream reaches ten knots at spring tides,")
s = d25['sun']; s['h'] = 9.0
sub(s, 'srcProvenance', "The hour is inferred: the fleet went north through the strait, the way the flood runs, and the record has the flood turn about midday on the 26th. A semidiurnal tide comes about 50 minutes earlier each day, so on the 25th the flood turned about 11:10 and ran strongest about 08:10.",
 "The hour is inferred: the fleet went north through the strait, the way the flood runs. The Korea Hydrographic and Oceanographic Agency's hindcast has the flood strongest at 09:51 sun time on the 26th (streamProvenance). A semidiurnal tide comes about 50 minutes later each day, so on the 25th the flood ran strongest about 09:00 and turned about 11:10.")
e = C['The ebb']; s = e['sun']; s['h'] = 14.35; s['w'] = 'the ebb at its strongest, 14:40 Korean Standard Time in the hindcast'
sub(e, 't', "The ebb runs to full strength — against the Japanese now, and with the Korean attack. Ships that cannot make three and a half knots over water making four against them drift back through their own fleet;",
 "The ebb is at its strongest about 14:40: 2.7 m/s (5.2 knots) through the neck and about 1.9 knots in the basin, against the Japanese now and with the Korean attack. Oared ships in and near the neck cannot hold their place against five knots, and drift back through their own fleet;")
sub(b, 'sunProvenance', "The ebb's hour is inferred: a tidal stream runs strongest about three hours after it turns, and the record has it turn about midday. 25 October is inferred the same way: the draft diary says the fleet moved 'riding the tide', and the flood ran north about three hours before a turn 50 minutes earlier than the battle day's.",
 "The ebb's hour is the hour the Korea Hydrographic and Oceanographic Agency's hindcast puts the ebb at its strongest, 14:40 Korean Standard Time, 14:21 sun time (streamProvenance). 25 October is inferred from the same hindcast: the draft diary says the fleet moved 'riding the tide', and the flood ran strongest about 50 minutes earlier on the 25th than on the 26th, at about 09:00.")
b['streamProvenance'] = ("The stream on 26 October is the Korea Hydrographic and Oceanographic Agency's hindcast for the neck of Uldolmok, made by harmonic analysis of six months of measurements there from November 2009 with a horizontal acoustic Doppler profiler (Byun Do-seong et al., The Sea, November 2010; Byun, Lee Min-woong and Lee Hojeong, J. Korea Inst. Military Sci. Tech. 14 (2), 2011, pp. 189-197). The agency's release (Yonhap, 21 October 2010) gives the day: slack and the north-west flood beginning at 06:30, the flood strongest at 10:10 at 4.0 m/s, the turn to the south-east ebb at 12:21, the ebb strongest at 14:40 at 2.7 m/s, and slack at 18:56. Three steps are inference. "
  "(1) The hours are taken to be Korean Standard Time, the agency's clock for its predictions; the release does not say. Uldolmok lies at 126.30 E, so the sun runs 18.8 minutes behind that clock on 26 October, and the turn falls at 12:02 sun time, which agrees with the diary's 'about midday'. "
  "(2) The rates are for the neck, 335 m wide on the battle's shore raster. The fleets lay in the basin north of it, 920 m wide at the fight's water, and the strait is the basin's only opening, so the same water passes both: the basin's rate is taken as the neck's times 335/920, which assumes the two sections are equally deep. That gives 2.8 kn on the flood and 1.9 kn on the ebb at their strongest. "
  "(3) Between the five events the rate rises and falls as a quarter sine. The sets are the strait's axis, 320 and 140 degrees. Research/myeongnyang-stream.py writes each day's stream, rate and set.")
open(P, 'w').write(json.dumps(D, ensure_ascii=False, separators=(',', ':')))
print('ok')
