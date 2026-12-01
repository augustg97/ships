import json,urllib.request,sys,urllib.parse
m=json.load(urllib.request.urlopen('https://archive.org/metadata/artofriggingcont1806stee'))
srv,d=m['server'],m['dir']
for q in sys.argv[1:]:
    u=f"https://{srv}/fulltext/inside.php?item_id=artofriggingcont1806stee&doc=artofriggingcont1806stee&path={d}&q="+urllib.parse.quote(q)
    r=json.load(urllib.request.urlopen(u))
    for x in r.get('matches',[])[:20]:
        print(q,'|',[p['page'] for p in x['par']], x['text'][:140].replace('\n',' '))
