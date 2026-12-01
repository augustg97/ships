import json,sys
src,dst=sys.argv[1:3]
d=json.load(open(src)); v=[v for v in d['vessels'] if v['id']=='ship-of-the-line'][0]; h=v['hull']
def F(s):
    o=[]
    for t in s.split(','):
        p=t.split(); o.append(None if p[0]=='-' else [int(p[0]), float(p[1]) if '.' in p[1] else int(p[1])])
    return o
fore=dict(timbers=['dead-flat','B','F','K','O','S','U','X'],
 stationFt=F('66 0,60 6,49 6,38 6,27 6,16 6,11 0,5 6'),
 lowerBreadthFt=F('21 3,21 3,21 4,21 8.75,22 7.75,24 3.25,25 5.5,27 1'),
 upperBreadthFt=F('23 4,23 4,23 4.25,23 5.5,24 0,25 3,26 2.25,27 6'),
 topTimberFt=F('35 4,35 5,35 8,36 0.75,36 6.5,37 2,37 6.5,38 0'),
 topsideFt=F('- -,- -,37 10,38 2.75,38 8.5,39 4,39 8.5,40 2'),
 mainHalfFt=F('24 0,24 0,24 0,23 10.75,23 0,20 3.25,17 5.25,12 6'),
 topTimberHalfFt=F('20 8,20 8,20 8,20 5.5,19 11,18 8.5,17 8.5,16 3.25'),
 topsideHalfFt=F('20 3,20 3,20 3,20 1.5,19 8,18 7.5,17 8.5,16 3.25'),
 diagonalsFt=[F('8 1.75,8 1.5,8 0,7 7.75,6 10.5,4 11,2 11,- -'),F('12 10.5,12 9.5,12 4.25,11 5.5,9 10.75,7 3.5,5 2,1 9'),
  F('17 6,17 4.25,16 7.5,15 2.75,13 0,9 9.5,7 4.5,3 5.5'),F('21 0.25,20 11.25,20 5.25,19 0.25,16 5.5,12 6.75,9 9.5,5 7.5'),
  F('21 11.75,21 11,21 7.5,20 7.25,18 3.25,14 4,11 2,6 9'),F('22 9.75,22 9.25,22 7,21 10.5,20 0.25,16 1.5,12 8.5,7 11.5')],
 diagonal=[dict(up=[7,8],base=[3,10]),dict(up=[10,9],base=[8,0.5]),dict(up=[13,8.75],base=[13,0.5]),dict(up=[16,5.75],side=[0,3.5]),dict(up=[17,10],side=[5,1.75]),dict(up=[19,2],side=[6,6.5])])
aft=dict(timbers=['4','8','12','16','20','24','28','32','34','36'],
 stationFt=F('93 6,81 2,70 2,59 2,48 2,37 2,26 2,15 2,9 8,4 2'),
 lowerBreadthFt=F('21 3,21 3,21 3.5,21 5,21 8.75,22 4,23 3,24 7.25,25 5.5,26 5.5'),
 upperBreadthFt=F('23 4,23 4.25,23 5,23 6,23 8.5,24 0.5,24 7.5,25 6,26 1,26 9.25'),
 topTimberFt=F('35 4,35 6.5,35 9.75,36 2.25,36 8.75,37 4.75,38 2.25,39 1.5,39 8,40 2.75'),
 topsideFt=F('- -,38 6.5,39 3.75,39 8.25,40 2.75,42 0.75,42 10.25,43 9.5,44 4,44 10.75'),
 mainHalfFt=F('24 0,23 11.5,23 11,23 8.75,23 3,22 6,21 5,19 11,18 10.75,17 7.5'),
 topTimberHalfFt=F('20 8,20 8,20 6.5,20 4.25,19 11.25,19 2,18 0.5,16 7.5,15 9.5,14 10.75'),
 topsideHalfFt=F('20 3,19 10.5,19 9,19 7,19 3,18 6,17 3,15 9,14 11,14 2'),
 diagonalsFt=[F('8 1.75,8 1.5,8 0.25,7 9,7 3.25,6 5,5 2.5,3 6.75,2 6,1 2'),F('12 10.5,12 8.875,12 4.75,11 9.25,10 10.25,9 5.5,7 6.25,5 0,3 4.5,1 6.5'),
  F('17 6,17 2.75,16 8.25,15 11,14 8.25,12 10.75,10 3.5,7 0.5,4 10.5,2 3.5'),F('24 4,24 3,23 10.5,23 1.25,22 0.25,20 2.5,17 5.25,13 10,11 4.5,7 7.5'),
  F('25 10,25 9.5,25 6.25,25 0,24 1,22 5.5,20 0,16 8.5,14 3.5,10 5'),F('26 9.75,26 9.25,26 7,26 2,25 4.25,24 0,22 0.5,19 2,16 11.5,13 7.25')],
 diagonal=[dict(up=[7,8],base=[3,10]),dict(up=[10,9],base=[8,0.5]),dict(up=[13,8.75],base=[13,0.5]),dict(up=[21,9],base=[22,3.5]),dict(up=[24,8],side=[3,10.5]),dict(up=[27,1.75],side=[8,5.75])])
for t in (fore,aft):
    n=len(t['timbers'])
    for k,x in t.items():
        if k.endswith('Ft') and k!='diagonalsFt': assert len(x)==n,(k,len(x),n)
    for x in t['diagonalsFt']: assert len(x)==n
PROV=("RECORDED, r388. Steel, The Elements and Practice of Naval Architecture (1805; 1822 edition, archive.org elementspractice00stee), 'Tables for forming the bodies', "
 "'Bodies of the ship of 74 guns and 1828 tons' (page n462, build/staging/r388/dl/leaf462.jpg, 2954 x 3946 px, read off crops at the scan's own size, about 37 px to a digit). The table gives eight timbers in the fore body and ten in the after body. "
 "For each it gives the station (from the foremost perpendicular in the fore body, from the after perpendicular in the after body), the heights over the upper edge of the rabbet of the keel of the lower and upper height of breadth, the top-timber line and the topside line, "
 "the half-breadths at them, and the length from the middle line to the timber along each of six diagonals. Book II (djvu 16058-16215) draws the body plan from it. The model computes each timber's section from those points and joins them along the ship. "
 "Until r388 the hull was a class loft: a superellipse section scaled by a power-law waterline. On it the foremost timber, X, was 2.27 m from the middle line at the sheer. Steel's is 4.96 m at the top-timber line.")
CONT=("The table's 74 is 175 ft 6 in between the perpendiculars (the tier of ports' sum, r381). This hull's waterline is 51 m, about 2.4 m shorter, so a timber is placed by its fraction of the length and the fore and after ends keep the model's rakes. "
 "The half-breadths are moulded, and no plank is added to them. Under the water the heights are spread over the model's draught of 6.6 m, where Steel's is 5.59 m to the rabbet. Afore timber X and abaft timber 36 the table gives nothing, and the shape there is carried on from the last two timbers. "
 "Between the upper height of breadth and the top-timber line one point is added on Steel's 15 ft upper breadth sweep. The wing transom is put 9 in over timber 36's lower height of breadth, and the transoms under it are carried 8 ft down to the post: both are class figures. Over the topside line the side goes on at the lean it has between the top-timber line and the topside line. The beakhead's flat bulkhead is not drawn.")
h['bodies']=dict(fore=fore,aft=aft,lppFt=[175,6],upperSweepFt=15,sourceYear=1805,provenance=PROV,contested=CONT)
q=[i for i in h['islands']['list'] if i['name']=='Quarterdeck'][0]; q['ports']['betweenDeadeyes']=True
q['portsProvenance']+=" r388: a port in the run of a channel is moved from its even station to the middle of the nearest space between two deadeyes. Steel (Book II, djvu 15707) places the quarterdeck's ports 'where there is a vacancy between the dead-eyes to admit of them ... as nearly as possible at equal distances'. Until then a main shroud passed through a gun on each side."
h['channels']['contested']+=" r388: with the side drawn from Steel's table of bodies, every lower shroud on these 1 ft 8 in channels passes outside the rail and the raised decks' sides, which is what his table asks of the breadth ('or sufficient to clear the shrouds of the roughtree rail'). On the old loft, whose barricades stood plumb, thirty crossed the rail."
open(dst,'w').write(json.dumps(d,indent=1,ensure_ascii=False) if False else json.dumps(d,indent=2,ensure_ascii=False)+'\n')
