import json,re
R='/Users/augustgweon/Ships/'; src=open(R+'build/staging/r384/vessels.head.json').read()
ft=lambda f,i:round((f+i/12)*.3048,4)
SRC="Steel, The Elements and Practice of Naval Architecture (1805; 1822 edition, archive.org elementspractice00stee, page scans at 3013 px, about 30 px to an inch of type; build/staging/r384/steel/). "
S74={"list":[{"name":"Main hatch","lenM":ft(8,6),"widM":ft(6,4),"aftAforeMainM":ft(6,0)},
 {"name":"Fore hatch","lenM":ft(4,9),"widM":ft(4,9),"foreAbaftForeM":ft(32,3)},
 {"name":"After hatch","lenM":ft(4,8),"widM":ft(4,8),"foreAbaftMainM":ft(6,6)}],
 "coamingM":{"above":ft(0,3.5),"thick":ft(0,10),"headLedge":ft(0,5.5)},"barM":[ft(0,3),ft(0,2.5)],
 "card":" Its size and its distance from the mast are Steel's for a 74 (1805). He puts the upper deck's hatchways over the gun deck's.",
 "sourceYear":1805,
 "provenance":"RECORDED, r384. "+SRC+"The 74-gun column. Folio XXI (leaf 527, rows S to B): the main hatchway 8 ft 6 in fore and aft, 6 ft 4 in thwartships, its aftside 6 ft 0 in afore the centre of the main-mast; the fore hatchway 4 ft 9 in by 4 ft 9 in, its foreside 32 ft 3 in abaft the centre of the foremast; the after hatchway 4 ft 8 in by 4 ft 8 in. Folio XXII (leaf 529, row A): the after hatchway's fore side 6 ft 6 in abaft the centre of the main mast. Folio XXXIII (leaf 551): the upper deck's hatchways 'to be over those on the Lower-deck, viz. the Main, Fore, and After Hatchways, and to be of the same dimensions'. Folio XXXIV (leaf 553, rows X to Z): the upper deck's coamings thick 11 in on the underside and 10 in on the upper, standing 3 1/2 in above the deck. Folio XXXV (leaf 555): head-ledges 5 1/2 in; grating ledges and battens 3 in broad. The opening, 2 1/2 in square, is Folio XXIII's for the gun deck.",
 "contested":"The quarterdeck covers the main and the after hatch on this model, and the forecastle half of the fore hatch. Steel gives the quarterdeck its own ladderways and gratings (Folio XLII), which are not drawn. The fore hatch stands 1.2 m forward of its tabled station, where its fore side falls under the jeer capstan: that capstan's station is Bellona's (1760) and the hatch's is Steel's (1805), and Steel puts his own capstan abaft the fore hatch and its ladderway (djvu line 17514). His text puts the hatch's fore side in line with the forecastle's after end (line 17439)."}
EI={"list":[{"name":"Main hatch","lenM":ft(7,0),"widM":ft(5,6),"aftAforeMainM":ft(4,4)},
 {"name":"Fore hatch","lenM":ft(4,6),"widM":ft(4,4),"foreAbaftForeM":ft(20,6)},
 {"name":"After hatch","lenM":ft(4,6),"widM":ft(4,4),"foreAbaftMainM":ft(14,4)}],
 "coamingM":{"above":ft(0,3),"thick":ft(0,6),"headLedge":ft(0,5)},"barM":[ft(0,2.5),ft(0,2.5)],
 "card":" Its size and its distance from the mast are Steel's for an East India ship of 1,257 tons (1805), carried back to a ship of 1620.",
 "sourceYear":1805,
 "era":"EXTENDED: Steel's table is of about 1805 and this hull is of 1620. Her hawse and cheeks records are carried back the same way.",
 "provenance":"RECORDED, r384, ERA-EXTENDED (see era). "+SRC+"The East India Ships column of 1257 tons, the column her hawse and cheeks records use. Folio XXI (leaf 528, rows S to B; the row names are leaf 527's): the main hatchway 7 ft 0 in fore and aft, 5 ft 6 in thwartships, its aftside 4 ft 4 in afore the centre of the main-mast; the fore hatchway 4 ft 6 in by 4 ft 4 in, its foreside 20 ft 6 in abaft the centre of the foremast; the after hatchway 4 ft 6 in by 4 ft 4 in. Folio XXII (leaf 530, row A): its fore side 14 ft 4 in abaft the centre of the main mast. Folio XXXIV (leaf 554): coamings 7 in thick on the underside, 6 in on the upper, standing 3 in above the deck. Folio XXXV (leaf 556): head-ledges 5 in; gratings' ledges and battens 2 1/2 in broad."}
WY={"count":5,"capstanFirst":True,"card":" The Wyoming newspapers of December 1909 and March 1910 gave the schooner five discharging hatches. Their sizes and stations are not recorded, so one stands between each two masts, and the size is a class figure.",
 "provenance":"COUNT RECORDED, r384. The Lusk Herald, 3 March 1910: 'She has three decks with five discharging hatches.' The Wyoming Tribune (Cheyenne), 21 December 1909, after the Boston Globe: 'There are five deck hatches and the distance to the bottom of the hold is 30 feet.' Both quoted in Sheridan Media, 'Wyoming on the High Seas' (4 November 2023). Their sizes and stations are CLASS: six masts leave five spaces, and one hatch is put in each, and the fourth moves clear of the capstan."}
CV={"capstanFirst":True,"provenance":"CLASS, r384. No plate has been read for this hull's hatches. The capstan is seated first and the hatches move clear of it, because with the hatches cut first no station along her 17 m is clear for the capstan's bars."}
def put(vid,key,val):
    global src
    i=src.index('"id": "%s"'%vid); j=src.index('"capstanProvenance"',i); pad=src[src.rfind('\n',0,j)+1:j]
    assert pad.strip()=='' and j-i<60000
    nx=src.find('"id": "',i+10); assert nx<0 or j<nx
    src=src[:j]+'"%s": '%key+json.dumps(val,ensure_ascii=False)+',\n'+pad+src[j:]
put('ship-of-the-line','hatchways',S74); put('east-indiaman','hatchways',EI); put('caravel','hatchways',CV); put('slave-ship','hatchways',dict(CV,provenance=CV['provenance'].replace('17 m','26 m'))); put('wyoming','hatchways',WY)
json.loads(src); open(R+'web/data/vessels.json','w').write(src)

def rep(a,b):
    global src
    assert src.count(a)==1,(src.count(a),a); src=src.replace(a,b)
rep("Drawn at u 0.225, between the fore and main masts, forward of the fore hatch.","Drawn at u 0.265, between the fore and main masts, forward of the fore hatch, which moves clear of it (hatchways, r384).")
rep("It is drawn at u 0.76, on the main deck under the aftcastle:","Since r384, when the hatches took Steel's sizes, it is drawn at u 0.65; from r351 to r383 it was at u 0.76, on the main deck under the aftcastle:")
rep("Drawn at u 0.38, forward of the main mast. At u 0.62 the ship's boat lay in the sweep of the bars.","Drawn at u 0.685. At u 0.62 the ship's boat lies in the sweep of the bars. Until r384 it was at u 0.38, because the after hatch's grating, since removed from among the benches, stood at u 0.70.")
rep("(r346). Drawn at u 0.62: the deck there is clear.","(r346). Drawn at u 0.605, the nearest clear station; until r384 the hatches stood elsewhere and it was at u 0.62.")
rep("Drawn at u 0.245, between the fore and main masts, forward of the fore hatch. From u 0.25 to 0.62","Drawn at u 0.295, between the fore and main masts, abaft the fore hatch, which stands at Steel's station (hatchways, r384). Until r384 it was at u 0.245, forward of a class hatch; from u 0.25 to 0.62")
rep("Drawn at u 0.24, between the fore and main masts, forward of the fore hatch. From u 0.245 to 0.62","Drawn at u 0.20, between the fore and main masts, forward of the fore hatch, which moves clear of it (hatchways, r384). From u 0.245 to 0.62")
rep("Drawn at u 0.745, abaft the after hatch and forward of the mizzen.","Drawn at u 0.76, abaft the after hatch and forward of the mizzen; until r384 at u 0.745.")
json.loads(src); open(R+'web/data/vessels.json','w').write(src)
