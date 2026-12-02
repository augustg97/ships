import json
P='/Users/augustgweon/Ships/web/data/battles.json'
B=json.loads(open(P).read()); bs={b['id']:b for b in B['battles']}
L=bs['lepanto']; C=L['campaign']
d=C[0]; assert d['sun']=={'md':[9,26],'kind':'fallback'} and d['d']=='16 September'
d['sun']={'md':[9,26],'kind':'read','h':0,'at':'rise','w':'at break of day',
  'src':"Bartolomeo Sereno, Commentari della guerra di Cipro e della lega (Monte Cassino, 1845), p. 157, the morning after 15 September: 'la mattina seguente da tutta l'armata seguito, nello spuntar del giorno, dal medesimo porto levossi' (the next morning, followed by the whole fleet, he weighed from the same port at break of day). Contarini (Historia, Venice 1572, fol. 36r) gives the day, 16 September, and no hour."}
d=C[1]; assert d['sun']=={'md':[10,7],'kind':'fallback'} and d['d']=='27 September'
d=C[2]; assert d['sun']=={'md':[10,15],'kind':'fallback'} and d['d']=='5 October'
old='Off Cephalonia a ship out of Crete brings the news from Cyprus'
assert old in d['t']
d['d']='4 October'
d['t']=d['t'].replace(old,'Off Cephalonia, in the afternoon, a brigantine out of Crete brings the news from Cyprus')
d['sun']={'md':[10,14],'kind':'read','h':15,'w':'in the afternoon',
  'src':"Relación cierta y verdadera (the Escorial relation), Colección de documentos inéditos para la historia de España, vol. 3 (1843), pp. 240–241: the fleet anchored at Fiscardo 'á las cuatro por la mañana' on 4 October, and 'Este día á la tarde llegaron á las guardias un bergantín que venia de Candía, con aviso do como Famagosta se había dado' (this day in the afternoon a brigantine from Candia reached the guard boats with word that Famagusta had surrendered). Sereno (p. 170) also puts the news on 4 October, the feast of St Francis.",
  'contested':"The day is contested: Contarini (Historia, fol. 40r) has the letters from Crete reach the fleet at Val d'Alessandria on 5 October, and gives no hour. The relation and Sereno say 4 October; the card follows them."}
d=C[3]; assert d['sun']=={'md':[10,16],'kind':'fallback'} and d['d']=='6 October'
old='The fleet anchors at Petala among the Echinades, thirty-five miles from the enemy.'
assert old in d['t']
d['t']=d['t'].replace(old,"Bad weather holds the fleet in Val d'Alessandria on Cephalonia until evening. It weighs at six, is clear of the channel at nightfall, and lies to short of the Curzolari islands to wait for day, about forty miles from the enemy.")
d['sun']={'md':[10,16],'kind':'read','h':0,'at':'dark','w':'at nightfall',
  'src':"Sereno, Commentari, p. 182: on 6 October the fleet 'dal porto di Val d'Alessandria si parte' and only got clear 'appena con la notte' (just at nightfall). The Escorial relation (CODOIN 3, p. 241) has it held at Valle Alexandri 'por mal tiempo hasta las seis en la noche, que salió' (by bad weather until six at night, when it left). Contarini says it left at the second watch of the night going into Sunday 7 October; Diedo says it weighed in the night before the 7th and reached the Curzolari about an hour and a half after daybreak."}
sp=L['sunProvenance']; old='The days before the battle give no hour and are drawn at 10:00 sun time as a fallback.'
assert old in sp
L['sunProvenance']=sp.replace(old,"Three of the four days before the battle have an hour from a contemporary account: the fleet left Messina at break of day on 16 September (Sereno), the news of Famagusta came in the afternoon of 4 October (the Escorial relation; Contarini says 5 October), and the fleet left Val d'Alessandria at nightfall on 6 October (Sereno; the relation says six). Nightfall is the sun 6 degrees under. 27 September at Corfu has no hour in these accounts and is drawn at 10:00 as a fallback. The Italian sources count the hours from sunset; none of the hours drawn here depends on that count.")
open(P,'w').write(json.dumps(B,ensure_ascii=False,separators=(',',':')))
print('ok')
