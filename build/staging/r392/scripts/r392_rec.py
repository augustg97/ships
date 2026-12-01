import json,sys
raw=open(sys.argv[1],encoding='utf8').read(); V=json.loads(raw)
H=[v for v in V['vessels'] if v['id']=='ship-of-the-line'][0]['hull']
tm=round(66/(43+2/12),4); ft=round((58+8/12)/(38+4/12),4); mt=round(49/(32+5/12),4); tg=round(33/(21+7/12),4)
H['staysails']={'clothIn':23,'masts':{
 '1':[{'name':'Main topmast staysail','on':'Main topmast preventer stay','leechYd':18,'buntYd':7,'foot':19,'gored':2,'scale':tm,'downM':2.8,'leeDeg':9,'tackTo':{'shroud':0,'below':2.5},'sheetTo':{'gunX':-2.5}},
      {'name':'Middle staysail','on':'Middle staysail stay','stay':'middle','stayCircM':0.1016,'leechYd':10.25,'buntYd':4.25,'foot':16,'gored':0,'scale':tg,'downM':2.2,'leeDeg':13,'tackTo':{'shroud':0,'below':1.5},'sheetTo':{'gunX':-3.2}},
      {'name':'Main topgallant staysail','on':'Main topgallant staysail stay','stay':'topgallant','stayCircM':0.0762,'leechYd':10.5,'buntYd':2.5,'foot':13,'gored':0,'scale':tg,'downM':0.8,'leeDeg':14,'tackTo':{'shroud':0,'below':2.6},'sheetTo':{'gunX':-3.9}}],
 '2':[{'name':'Mizen staysail','on':'Mizen stay','leechYd':9,'buntYd':5,'foot':15,'gored':2,'scale':1.18,'downM':5.0,'leeDeg':6,'tackTo':{'deckX':5.2},'sheetTo':{'gunX':20.0}},
      {'name':'Mizen topmast staysail','on':'Mizen topmast stay','leechYd':10.5,'buntYd':3,'foot':12,'gored':1,'scale':mt,'downM':3.2,'leeDeg':11,'tackTo':{'shroud':1,'below':2.0},'sheetTo':{'shroud':2,'below':5}}]},
 'head':[{'name':'Fore topmast staysail','on':'Fore topmast staysail stay','leechYd':12,'foot':14,'scale':ft,'leeDeg':8,'sheetTo':{'gunX':-24.5}},
         {'name':'Jib','on':'Jib stay','leechYd':18,'foot':19,'footGoreIn':3,'scale':ft,'leeDeg':10,'sheetTo':{'gunX':-25.5}}]}
H['masts'][1]['staysailOn']=['Main topmast preventer stay','Middle staysail stay','Main topgallant staysail stay']
exec(open('scripts/prov.py').read()) if __import__('os').path.exists('scripts/prov.py') else None
open(sys.argv[2],'w',encoding='utf8').write(json.dumps(V,ensure_ascii=False,indent=2)+('\n' if raw.endswith('\n') else ''))
