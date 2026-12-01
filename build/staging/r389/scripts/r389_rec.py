import sys,json
src,dst=sys.argv[1:3]; raw=open(src).read(); v=json.loads(raw)
h=[x for x in v['vessels'] if x['id']=='ship-of-the-line'][0]['hull']
FP=-27.0686; WL=[18,4]
h['stem']={"form":"swept","fpX":FP,"waterlineOverRabbetFt":WL,"centreUpFt":[23,9],"centreAbaftFt":[24,0],"mouldedFt":[1,5],"headFt":[35,9],
 "sidedM":{"head":0.6096,"low":0.4318,"keel":0.381,"lowY":2.413},
 "provenance":"RECORDED, r389. Steel, The Elements and Practice of Naval Architecture (1805; 1822 edition, archive.org elementspractice00stee), Folio II (leaf 489, build/staging/r377/dl/leaf489.jpg, 2954 px across), the 74's column: the centre for sweeping the aft side of the stem 23 ft 9 in above the upper edge of the rabbet and 24 ft 0 in abaft the foremost perpendicular (rows L, M); the stem moulded 1 ft 5 in (row O); sided 2 ft 0 in at the head, 1 ft 5 in at the cheeks, 1 ft 3 in at the keel (rows P to R); the height of its forepart 35 ft 9 in (row N). Book II (djvu 15543) sweeps the stem with those figures. fpX is the foremost perpendicular registered on the drawn masts (steelPerpendiculars), as it stood when the stem was the class's line.",
 "contested":"Steel sets the stem's head at a distance before the foremost perpendicular that his table does not give, so above the sweep's centre the stem stands upright here; his curves forward a little. Under the water the heights are spread over the model's draught of 6.6 m, as the table of bodies' are. The foremost perpendicular stands 1.57 m before the model's waterline length, which is 51 m against his 175 ft 6 in (53.5 m) between the perpendiculars, so the planking now ends 1.3 m before lwl's forward end at the water. stemRake no longer draws the stem; it is kept because the stern's overhang is scaled by the sum of the two rakes (r129)."}
h['bowspritStiveIn']=16
h['bowspritProvenance']="RECORDED, r389: Steel, Folio XX (leaf 525, build/staging/r389/dl/leaf525.jpg), the 74's column, row R: 'Bowsprits to stive upwards, in a yard in length' 1 ft 4 in, taken along the spar, 26.4 degrees. It lies on the stem's head (Folio II, 35 ft 9 in over the rabbet) and its heel runs on inboard to the upper deck under the forecastle. The length outboard of the stem is still the class's 0.26 of the waterline."
h['headTable']={"beakheadFt":[7,6],"kneeFt":[15,0],"figureFt":[15,9],"hairAbaftFt":[3,9],"mainRailAtStemFt":[34,0],"kneeForeFt":[35,0],"scrollFt":[38,3],"figureTopFt":[42,0],
 "kneeSidedFt":[[1,4.5],[0,5]],"cutDownFt":0.8333,"foremostTimberFt":[8,0],"timbersSidedFt":[[0,7.25],[0,5.75],[0,4.25]],
 "mainRail":{"mouldedFt":[[1,0],[0,6]],"sidedFt":[[0,9.5],[0,5.75]]},"middleRail":{"mouldedFt":[[0,8],[0,4.375]],"sidedFt":[[0,6],[0,3.625]]},"lowerRail":{"mouldedFt":[[0,7.25],[0,4.125]],"sidedFt":[[0,5.25],[0,3.125]]},
 "ledgeFt":[[0,3],[0,2.5]],"carlingFt":[[0,5.25],[0,6.5]],"boomkinFt":[[1,3],[1,4]],"planksheerFt":[41,6],"timberHeadFt":[2,6],"foreYardHalfM":12.0,
 "kneeForeLineFt":[[15.0,35.0],[14.2,33.6],[12.4,31.2],[10.0,28.0],[7.2,23.6],[4.4,18.33],[2.5,14.6],[1.7,12.3],[1.9,8.5],[2.6,5.5]],
 "bobstayAtFt":[5.4,20.6],"figureHalfM":0.30,"sourceYear":1805,
 "provenance":"RECORDED, r389. Steel (1805; 1822 edition), the 74's column, read off the page scans (3013 px across). Folio XLVIII (leaf 581, build/staging/r377/dl/leaf581.jpg): the beakhead 7 ft 6 in from the foreside of the stem to the foreside of the bulkhead; the head, from the foreside of the stem to the fore part of the knee 15 ft 0 in, to the breast of the figure 15 ft 9 in, the hair-bracket's fore part 3 ft 9 in abaft the breast; over the rabbet the main rail's upper side at the stem 34 ft 0 in, the upper part of the knee at the fore part 35 ft 0 in, the scroll of the hair-bracket 38 ft 3 in, the upper part of the figure's head 42 ft 0 in; the knee sided 1 ft 4 1/2 in at the stem and 5 in at the fore part, cut down 10 in above the upper cheek. Folio XLIX (leaf 583): the main rail moulded 1 ft 0 in and 6 in, sided 9 1/2 in and 5 3/4 in; the middle rail 8 in and 4 3/8 in, 6 in and 3 5/8 in; the lower 7 1/4 in and 4 1/8 in, 5 1/4 in and 3 1/8 in; three head timbers sided 7 1/4, 5 3/4 and 4 1/4 in, the foremost 8 ft 0 in afore the stem. Folio L (leaf 585, build/staging/r389/dl/leaf585.jpg): ledges 3 in broad and 2 1/2 in deep; the carlings 5 1/4 in by 6 1/2 in; the boomkins, of fir, 1 ft 3 in by 1 ft 4 in, tapering to three quarters, 'length sufficient to plumb with the outer end of the fore yard when braced sharp'; two gammoning holes, two bobstay holes; the gripe 3 ft 9 in in the broadest place. Folio XLVII (leaf 579): the timber-head for the anchor-stopper 2 ft 6 in above the planksheer. Book II (djvu 15803-15872, 16605-16645) draws the head from them: the main rail level from the beakhead to the stem, 'a straight line' in plan from the side at the beakhead to the figure; the middle and lower rails dividing the height to the upper cheek evenly at every timber; the knee's foreside a serpentine line meeting the stem about six feet below the load-water line and spreading into the gripe; the boomkins at 36 degrees to the middle line, nearly over the middle head timber; two seats of ease a side, afore and abaft the boomkins.",
 "contested":"Steel's Plan of the Head (Plate 38) is not online, so the curves between his points are the class's: the knee's foreside (kneeForeLineFt), the main rail's sweep up to the hair-bracket and to its head at the beakhead, and the head timbers' hollow. The figure's shape is the class's inside his reach and height; he gives none. The planksheer (41 ft 6 in) is the top of the model's forecastle barricade and is higher than Steel's. The beakhead's bulkhead is not drawn: the forecastle still runs to the stem over the flat. The bobstays' holes have his number and size and no height in his table. Not drawn: the false rail, the iron horses, the head beam and its knees, the washboards, the bolsters."}
L=51.0
off=None
import math
W=18+4/12
hs=W+6.1175/0.3048
off=(FP+0.3048*(24-(25+2/12)))+17*0.0254+25.5
lo,hi=0.09,0.12
X=-20.8790
for _ in range(60):
    m=(lo+hi)/2; k=(0.26-m)/0.26; x=(m-0.5)*L+off*k*k
    if x<X: lo=m
    else: hi=m
h['masts'][0]['at']=round(lo,5); print('at',lo,'off',off)
h['masts'][0]['atProvenance']="r389: the mast stands where it stood (x -20.88 m); its station changed from 0.115 because the stem is Steel's and the forefoot's stations moved with it."
lo,hi=0.01,0.06; xB=FP-14*0.0254+7.5*0.3048
for _ in range(60):
    m=(lo+hi)/2; k=(0.26-m)/0.26; x=(m-0.5)*L+off*k*k
    if x<xB: lo=m
    else: hi=m
fc=[i for i in h['islands']['list'] if i['name']=='Forecastle'][0]; fc['u'][0]=round(lo,5); print('uB',lo,'xB',xB)
fc['beakhead']={"flatM":0.0762,"dealM":0.0381,"stanchionM":0.1651,"roundHouseM":0.9144,"chasePortM":0.762,"otherM":0.762,"planksheerM":0.84,"planksheerThickM":0.0762,"fifeThickM":0.0635,"fifeOpenM":0.2794,"headM":0.2032,
 "what":"The beakhead: the platform before the forecastle, and the flat bulkhead that closes the forecastle behind it. Doors lead out to the platform and to the gratings of the head, where the crew's seats of ease are.",
 "provenance":"RECORDED, r389. Steel, Folio XLVIII (leaf 581), the 74's column: from the foreside of the stem to the foreside of the bulkhead 7 ft 6 in; stanchions 6 1/2 in square; those next the side spaced to form a round-house 3 ft 0 in in the clear, the next a chase port 2 ft 6 in athwartships, the others about 2 ft 6 in asunder; the flat 3 in thick; the bulkheads outside and inside 1 1/2 in deal; the planksheer 3 in, the fife rail over it 2 1/2 in with an opening of 11 in between; the stanchions form timber-heads 8 in above the fife rail. Book II (djvu 15805): the beakhead is as high as the upper sides of the upper deck's port sills, and the bulkhead 'will likewise determine the foremost end of the forecastle'; (15313) the main rail at the stem is level with the upper part of the beakhead. The platform is laid at the head's gratings, under the main rail's upper side.",
 "contested":"The planksheer's height over the forecastle's deck (2 ft 9 in) is Folio LV's, over the sheer rail. The doors, the size of the round-houses before the bulkhead and the paint are the class's. Steel's chase port is open here as a dark panel and has no gun. Bellona (1760) has this bulkhead; Steel's table gives it to every ship of 50 guns and more."}
c=h['cheeks']
open(dst,'w').write(json.dumps(v,indent=2,ensure_ascii=False)+'\n')
print(len(raw),len(open(dst).read()), raw[:60].encode())
