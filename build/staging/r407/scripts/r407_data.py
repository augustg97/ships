import json
P='/Users/augustgweon/Ships/web/data/battles.json'
B=json.loads(open(P).read()); bs={b['id']:b for b in B['battles']}
WIDE={'armada':('gravelines',1.2,50.55,3.55,51.85),'salamis':('salamis',23.0,37.5,24.1,38.4),
      'lepanto':('lepanto',20.05,37.75,21.8,38.85),'myeongnyang':('myeongnyang',125.65,34.1,126.85,35.1)}
for k,(n,a,b_,c,d) in WIDE.items():
    sh=bs[k]['shore']; assert 'wide' not in sh
    sh['wide']={'src':f'data/terrain/{n}-wide.png','lon0':a,'lat0':b_,'lon1':c,'lat1':d,
      'cite':("Terrain Tiles on AWS (Mapzen terrarium, zoom 10, resampled to 150 m/px; land from SRTM, offshore from ETOPO1), baked by "
              "Research/bake-shore.py with the fine patch's treatments. It covers 45 km round every campaign day whose land disc (42 km) "
              "reaches the fine patch, and is drawn only outside it: inside, the fine patch takes over across a 1.5 km band at its edge. "
              "Before r407 the ground ended at the fine patch's edge in a straight line, and the land beyond it was drawn as sea.")}
# Salamis, the days after: Herodotus 8.107
d=bs['salamis']['campaign'][8]; assert d['sun']=={'md':[9,24],'kind':'fallback'}, d['sun']
old='Within days the king orders the fleet to the Hellespont to guard the bridges, and marches for home with most of the army.'
assert old in d['t']
d['t']=d['t'].replace(old,'Within days the king orders the fleet to the Hellespont to guard the bridges. It puts out from Phalerum in the night, and at daybreak the Greeks find it gone. The king marches for home with most of the army.')
d['sun']={'md':[9,24],'kind':'read','h':22,'w':'in the night',
  'src':"Herodotus 8.107: 'in the night, however, the admirals, by the king's command, put out to sea from Phalerum and made for the Hellespont again with all speed to guard the bridges for the king's passage'; 8.108: 'When it was day, the Greeks saw the land army abiding where it had been' (tr. Godley, Loeb, 1920). Herodotus gives no count of the days between the battle and this night; the date is drawn three days after the battle."}
# Myeongnyang, 25 October: the diary's draft, on the tide
d=bs['myeongnyang']['campaign'][1]; assert d['sun']=={'md':[10,25],'kind':'fallback'}, d['sun']
old='Yi withdraws through the strait and anchors at Usuyeong on its north side.'
assert old in d['t']
d['t']=d['t'].replace(old,'Yi takes the fleet north through the strait on the flood and anchors at Usuyeong on its north side.')
d['sun']={'md':[10,25],'kind':'inferred','h':8.2,'w':'on the flood, three hours before it turns',
  'src':"Yi Sun-sin's draft diary for 9/15 (lunar; 25 October 1597): 十五日癸卯 晴 乘潮水 領諸將移陣右水營前洋, 'Clear. Riding the tide, I led the captains and moved the station to the sea before Usuyeong.' The edited diary (李忠武公全書 8, 1795) omits the tide. The draft was read in a transcription with Lee Eun-sang's translation, not in facsimile. The hour is inferred: the fleet went north through the strait, the way the flood runs, and the record has the flood turn about midday on the 26th. A semidiurnal tide comes about 50 minutes earlier each day, so on the 25th the flood turned about 11:10 and ran strongest about 08:10."}
assert 'The days before give no hour' in bs['myeongnyang']['sunProvenance']
bs['myeongnyang']['sunProvenance']=bs['myeongnyang']['sunProvenance'].replace('The days before give no hour and are drawn at 10:00 sun time as a fallback.',
  "25 October is inferred the same way: the draft diary says the fleet moved 'riding the tide', and the flood ran north about three hours before a turn 50 minutes earlier than the battle day's. The month before covers two months and several places, gives no hour, and is drawn at 10:00 sun time as a fallback.")
assert bs['myeongnyang']['sunProvenance'].count('25 October is inferred')==1
sp=bs['salamis']['sunProvenance']; old="dawn is sunrise, mid-morning 09:30, afternoon 14:30, evening an hour before sunset, dusk just after it."
assert old in sp
bs['salamis']['sunProvenance']=sp.replace(old, old[:-1]+", the night 22:00, and the encirclement 'in darkness' 02:00. The fleet's departure from Phalerum is Herodotus' 'in the night' (8.107). The week before covers several days, gives no hour, and is drawn at 10:00 as a fallback.")
open(P,'w').write(json.dumps(B,ensure_ascii=False,separators=(',',':')))
print('ok')
