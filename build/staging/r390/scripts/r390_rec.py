import json,sys
raw=open(sys.argv[1],encoding='utf8').read()
V=json.loads(raw)
H=[v for v in V['vessels'] if v['id']=='ship-of-the-line'][0]['hull']
H['spritGear']={
 'bowspritFt':67.5,'bowspritDiaIn':35,'jibBoomFt':50.3333,'jibBoomDiaIn':14.5,'jackstaffIn':5,
 'spritsailYardFt':62,'spritsailYardDiaIn':13,
 'bobstayF':[0.667,0.745],'bobstayHoleFt':[[4.6,19.6],[6.0,22.2]],
 'bobstayIn':8,'collarBobIn':8.5,'heartIn':14,'laniardIn':4,
 'shroudF':[0.685,0.725],'shroudBoltM':[[0.055,1.75],[0.07,1.75]],'shroudBoltOutM':0.15,'shroudIn':8,'collarShroudIn':6.5,
 'slingsIn':6.5,'liftIn':3.5,'standingLiftIn':4.5,
 'guyIn':4.5,'guyBlockIn':13,'guyFallIn':3,'guyQuarter':0.5,'guyBoltU':[0.055,5.2],
 'martingaleM':2.4,'martingaleIn':4.5,'martingaleEndFt':7,
 'sourceYear':1794,
 'provenance':"RECORDED, r390. SPARS: Steel, Elements and Practice of Rigging and Seamanship (1794), Mastmaking, p. 49, 'Dimensions of Masts and Yards in the Royal Navy', the 74-gun ship of 1799 tons (archive.org bim_eighteenth-century_the-elements-and-practic_steel-david_1794_1, leaf 66, build/staging/r390/dl/m66.jpg, 3405 px wide): bowsprit 67 ft 6 in by 35 in; jib-boom 50 ft 4 in by 14 1/2 in; spritsail yard 62 ft 0 in by 13 in; fore yard 85 ft 0 in by 20 in. SHAPES, the same volume: the bowsprit's bed three tenths of its length and six inches from the butt, its diameters at the quarters 60/61, 11/12, 4/5 and 5/9 and 6/7 at the heel (p. 17); the cap five jib-boom diameters long, two and half a jackstaff broad, four ninths of that thick, the round hole its thickness under the top, the tenon's 2/7 of the bowsprit's diameter under the hole; the bees 2 1/4 diameters long, rising three inches in a foot of breadth; the jib-boom's saddle one third of the boom within the outer end and the slings' one fifth of the bowsprit's length (p. 32); the jib-boom's diameters 40/41, 11/12, 5/6 and 2/3 outside the cap (p. 35). ROPES: the Table of the Dimensions of Rigging (Art of Rigging, 1806, artofriggingcont1806stee n179 to n181, build/staging/r390/dl/h179.png, h180.png, t181.png), ships of 110 to 74 guns, inches round: bobstays 8 with 14-inch hearts, collars 8 1/2, laniards 4; bowsprit shrouds 8 with four 14-inch hearts, collars 6 1/2; spritsail-yard slings 6 1/2, lifts 3 1/2, standing lifts 4 1/2; jib-boom guy pendents 4 1/2 with 13-inch blocks, falls 3. LEADS: the same book, 'Progressive method of rigging': a bobstay through a hole in the knee of the head, double, like the link of a chain; the shrouds to eye-bolts on each side of the bow; the guys through thimbles on the quarters of the spritsail yard to the side near the cathead; the martingale stay through a score in the end of an ash bar on the fore side of the cap, to an eye-bolt in the head. Lever (1808) puts the first collar and the boom's saddle about two thirds out.",
 'contested':"The table gives a ship of 110 to 74 guns three bobstays; the 74's knee has two holes (Folio L), and two are drawn. The holes' heights, the eye-bolts' places in the bow, the collars' places between the saddle and the slings, the martingale's length and its stay's size (the jib guys') are class figures. The two spars' tops are Steel's lengths, so the bowsprit's heel stands between decks, under the upper deck. The jib-boom lies parallel to the bowsprit: the cap's figures put its axis where the saddle does, to 3 cm. The fore stays' hearts stand over the jib-boom with the collar's parts on each side of it, which no source read here states. Not drawn: the spritsail, the spritsail topsail and its yard, the horses, the braces of the spritsail yard, the jackstaff, the woolding.",
}
m=H['standing']['masts']['0']['stays']
tg=[s for s in m if s['name']=='Fore topgallant stay'][0]; tg['to']={'on':'jibBoom','f':0.97}
H['headTable']['foreYardHalfM']=12.95
# text that described the old class head, or the class bowsprit
H['bowspritProvenance']=H['bowspritProvenance'].split(' It lies on')[0]+" It lies on the stem's head (Folio II, 35 ft 9 in over the rabbet). Its length is hull.spritGear's (r390)."
H['cheeks']['contested']="The cheeks are laid from the hawse-holes, whose height is itself CLASS (hawse.height). On Steel's waterline (18 ft 4 in over the rabbet, r378) his lower cheek's lower side at the stem, 26 ft 3 in, is 2.41 m over the water; the model's is 2.03 m, 0.38 m lower. The heights are not moved yet, because the holes would move with them."
hc=H['headTable']['contested']
a="The beakhead's bulkhead is not drawn: the forecastle still runs to the stem over the flat. "
assert a in hc; H['headTable']['contested']=hc.replace(a,'').replace('The bobstays\' holes have his number and size and no height in his table. ','')
H['headTable'].pop('bobstayAtFt')
open(sys.argv[2],'w',encoding='utf8').write(json.dumps(V,ensure_ascii=False,indent=2)+('\n' if raw.endswith('\n') else ''))
