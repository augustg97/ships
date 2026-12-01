import json
P='/Users/augustgweon/Ships/'
raw=open(P+'build/staging/r387/vessels.head.json',encoding='utf8').read()
d=json.loads(raw)
I=0.0254
def r(x): return round(x*I,4)
def stay(name,frm,circ,to,heart=None,collar=None,block=None):
    o={'name':name,'from':frm,'circM':r(circ),'to':to}
    if heart: o['heartM']=r(heart)
    if collar: o['collarM']=r(collar)
    if block: o['blockM']=r(block)
    return o
def bs(frm,pairs,circ,de): return {'from':frm,'pairs':pairs,'circM':r(circ),'deadeyeM':r(de)}
st={'masts':{
 '0':{'stays':[
   stay('Fore stay','lower',18,{'on':'bowsprit','f':0.70},26,9.5),
   stay('Fore preventer stay','lower',11.5,{'on':'bowsprit','f':0.80},16,6.5),
   stay('Fore topmast stay','topmast',8.5,{'on':'bees','f':0.955,'side':-1}),
   stay('Fore topmast preventer stay','topmast',6.5,{'on':'bees','f':0.955,'side':1}),
   stay('Fore topgallant stay','topgallant',4.5,{'on':'bees','f':0.99,'side':0})],
  'backstays':[bs('topmast',3,7,11),bs('topgallant',2,4,7)]},
 '1':{'stays':[
   stay('Main stay','lower',19,{'on':'stem','f':0.13,'side':-1,'overStemM':0.35},26,14),
   stay('Main preventer stay','lower',13,{'on':'mast','overDeckM':7.4},17,6),
   stay('Main topmast stay','topmast',8.5,{'on':'lead','at':'cap','down':'deck','side':-1},None,7,20),
   stay('Main topmast preventer stay','topmast',6.5,{'on':'lead','at':'bibs','down':'deck','side':1},None,5,16),
   stay('Main topgallant stay','topgallant',4.5,{'on':'lead','at':'topmast','down':'top'},None,3.5,13)],
  'backstays':[bs('topmast',3,7,11),bs('topgallant',2,4,7)]},
 '2':{'stays':[
   stay('Mizen stay','lower',8.5,{'on':'lead','at':3.6576,'down':'deck'},None,7,9),
   stay('Mizen topmast stay','topmast',5,{'on':'lead','at':'bibs','down':2.2},None,4,14),
   stay('Mizen topgallant stay','topgallant',3.5,{'on':'lead','at':'topmast','down':'top'},None,3,9)],
  'backstays':[dict(bs('topmast',2,4.5,8),feet=[1,3]),bs('topgallant',1,3.5,7)]}},
 'sourceYear':1806,
 'provenance':"RECORDED, r387. Steel, The Art of Rigging (1806 edition, archive.org artofriggingcont1806stee; page scans at 2400 px, about 11 px to a millimetre of the type). SIZES, from the Table of the Dimensions of the Standing and Running Rigging, column 'Ships from 110 to 74 guns', circumferences in inches: fore stay 18 with hearts of 26, its collar 9 1/2; fore preventer stay 11 1/2, hearts 16, collar 6 1/2 (n182, n183); fore topmast standing backstays 7, deadeyes 11, six in number; stay 8 1/2, preventer 6 1/2 (n186, n187); fore topgallant backstays 4, deadeyes 7, four in number, stay 4 1/2 (n190); main stay 19, hearts 26, collar 14; preventer 13, hearts 17, collar 6 (n192); main topmast backstays 7, deadeyes 11, six; stay 8 1/2, its collar 7 with a 20-inch block; preventer 6 1/2, collar 5, block 16 (n197); main topgallant backstays 4, deadeyes 7, four; stay 4 1/2, block 13 (n199); mizen stay 8 1/2 (n200), its collar 7 (n201); mizen topmast backstays, deadeyes 8, four; stay 5, collar 4, block 14 (n204). A number of deadeyes is both sides together: the same table gives twenty for the lower shrouds. WHERE (djvu lines 6241-6265, 6758-6848, 7259-7280): the fore stay and its preventer to collars lashed under the bowsprit; the main stay to a heart above the bowsprit chock, its collar through the standard in the head; the main preventer stay to a collar round the fore mast; the mizen stay through a thimble on a collar round the main mast 'twelve feet up from the deck', to an eye-bolt in the deck; the main topmast stay through a block at the fore-mast head above the rigging, down 'between the catharpins and the mast' to an eye-bolt close abaft the mast; its preventer through a thimble close up to the bibs, to another; the mizen topmast stay through a thimble at the main mast close up to the bibs, set up to a collar below the catharpins; the main and mizen topgallant stays through a block at the topmast head of the mast ahead, set up at the trestletrees; the topmast backstays to small deadeyes in the after end of the channel, the topgallant backstays to others in its after part.",
 'contested':"CLASS, because Steel gives no figure: the stations of the collars on the bowsprit (0.70 and 0.80 of its length outboard of the stem; he gives their order); the side on which the main stay passes the fore mast (starboard); the height of the main preventer's collar (7.4 m over the forecastle, which keeps it over the main stay); the places of the topmast backstays' deadeyes among the shrouds'. The table gives no mizen topgallant mast: its stay and its one pair of backstays are 3 1/2 in. The circumference of the mizen topmast's backstays is worn away on the scan; 4 1/2 in is the figure of the same mast's shifting backstays and futtock shrouds. NOT DRAWN: the breast and shifting backstays; the topmast stays' tackles in the bow; the stays' eyes, mouses and collars at the masthead; the bobstays and bowsprit shrouds of the table; the jib-boom, so the fore topgallant stay ends at the bowsprit's end, where Steel leads it to the end of the jib-boom."}
v=[v for v in d['vessels'] if v['id']=='ship-of-the-line'][0]; v['hull']['standing']=st
ind=1 if raw.startswith('{\n ') and not raw.startswith('{\n  ') else 2 if raw.startswith('{\n  ') else None
out=json.dumps(d,ensure_ascii=False,indent=ind)
chk=json.dumps(json.loads(raw),ensure_ascii=False,indent=ind)
print('roundtrip',chk.strip()==raw.strip(),ind)
open(P+'build/staging/r387/vessels.new.json','w',encoding='utf8').write(out+('\n' if raw.endswith('\n') else ''))
