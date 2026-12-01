import json,sys
raw=open(sys.argv[1],encoding='utf8').read()
V=json.loads(raw)
H=[v for v in V['vessels'] if v['id']=='ship-of-the-line'][0]['hull']
H['sparTable']={
 'masts':{
  '0':{'lengthFt':[98,6],'diaIn':32.75,'topmastFt':[58,8],'topmastIn':19.75,'topgallantFt':[29,4],'topgallantIn':9.75,
       'yards':{'course':{'ft':[85,0],'in':20},'topsail':{'ft':[62,0],'in':13},'topgallant':{'ft':[40,6],'in':8.25}},
       'step':{'cuttingDownIn':50.2,'keelsonIn':17,'stepIn':14}},
  '1':{'lengthFt':[111,0],'diaIn':37,'topmastFt':[66,0],'topmastIn':19.75,'topgallantFt':[33,0],'topgallantIn':11.25,
       'yards':{'course':{'ft':[97,0],'in':23},'topsail':{'ft':[70,0],'in':15},'topgallant':{'ft':[46,6],'in':9.5}},
       'step':{'cuttingDownIn':22.35,'keelsonIn':17,'stepIn':17}},
  '2':{'lengthFt':[95,0],'diaIn':22.25,'topmastFt':[49,0],'topmastIn':13.5,'topgallantFt':[24,6],'topgallantIn':8.125,
       'yards':{'course':{'ft':[62,0],'in':13},'topsail':{'ft':[47,0],'in':9.75},'topgallant':{'ft':[31,6],'in':6.375}},
       'step':{'cuttingDownIn':54.8,'keelsonIn':17,'stepIn':17}}},
 'sourceYear':1794,
 'provenance':"RECORDED, r391. LENGTHS AND DIAMETERS: Steel, Elements and Practice of Rigging and Seamanship (1794), Mastmaking, p. 49, 'Dimensions of Masts and Yards in the Royal Navy', the 74-gun ship of 1799 tons (archive.org bim_eighteenth-century_the-elements-and-practic_steel-david_1794_1, leaf 66; build/staging/r390/dl/m66.jpg, 3405 px wide, about 22 px to a digit; crop build/staging/r391/dl/p49-74.png). The lowest yard of the mizen mast is the row 'Cross Jack'. SHAPES, the same volume, p. 16: a lower mast is the given diameter at the partners, 60/61 of it at the first quarter of the span from there to the head, 14/15 at the second, 6/7 at the third, 3/4 at the lower part of the head and 5/8 at the top; a topmast and a topgallant mast have the same quarters over the cap, 13/16 at the hounds, 9/13 at the lower part of the head and 6/11 at the top; a yard (p. 46) is 30/31, 7/8 and 7/10 at its quarters and 3/7 at the arm. STEPS: Steel, Elements and Practice of Naval Architecture (1805; 1822 edition, archive.org elementspractice00stee). The cutting-down line over the rabbet, from the bodies of the 74 of 1828 tons (leaf 462), taken at each mast's centre (Folio XX) between the two timbers beside it: 4 ft 2 1/4 in at the fore mast, 1 ft 10 3/8 in at the main, 4 ft 6 3/4 in at the mizen. The keelson 1 ft 5 in square over it (Folio VI, leaf 497, row A). The main step 1 ft 5 in deep on the keelson (Folio XIII, leaf 511, row U). The sum is set down from the water by the 18 ft 4 in of hull.sheerTable, and the mast's height over the deck is what is left. CHECK, on Eckersberg's Asow (r347, 1 m either way): the main top reads 21.6 m over the upper deck and is drawn at 21.5 m.",
 'contested':"The digits of the fractions are small: the fore and main topmasts' 19 3/4 and the fore topgallant mast's 9 3/4 could be read as 1/4, and Steel's rules (9/10 of an inch and one inch to the yard) decide for 3/4. CLASS, because no table read here gives a figure: the fore step's height on the keelson (14 in, the depth of its carlings, Folio XIII) and the mizen step's (17 in, the main step's). The mizen mast is stepped in the hold, on the keelson. Steel's naval tables of 1805 step it on the gun deck, but a mast of 95 ft stepped there would stand higher over the deck than the main mast. The table gives the mizen a lateen yard of 84 ft and no driver boom; the model has the gaff and boom of the later driver. The royal yards and the studding-sail booms of the same page are not drawn. The figures are for a 74 of 1799 tons, and the hull's bodies are a 74 of 1828 tons.",
}
H.pop('mastStep')
for i in (0,1,2):
    m=H['masts'][i]
    m['heightProvenance']="r391: the mast's length is hull.sparTable's. `height`, its share of the main mast, is not used for it."
open(sys.argv[2],'w',encoding='utf8').write(json.dumps(V,ensure_ascii=False,indent=2)+('\n' if raw.endswith('\n') else ''))
m=H['masts'][2]
m['staysailOn']=['Mizen stay','Mizen topmast stay']
m['staysailOnProvenance']="RECORDED, r391: Steel, The Art of Rigging (1806), 'Progressive method of rigging', 'Rigging and bending the mizen-topmast staysail': 'This sail bends to the mizen-topmast stay, with hanks and seizings.' The mizen staysail has a stay of its own beside the mizen stay in a large ship, from the masthead to a collar round the main mast, and bends to the mizen stay itself in a small one; it is drawn on the mizen stay."
open(sys.argv[2],'w',encoding='utf8').write(json.dumps(V,ensure_ascii=False,indent=2)+('\n' if raw.endswith('\n') else ''))
