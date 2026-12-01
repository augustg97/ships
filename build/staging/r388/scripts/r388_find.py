import json,re,subprocess,sys
m=json.loads(open('meta.json').read(),strict=False)
for q in ['Topside half','74 guns and 1828','Station from the foremost perpendicular']:
    import urllib.parse
    u=f"https://{m['server']}/fulltext/inside.php?item_id=elementspractice00stee&doc=elementspractice00stee&path={m['dir']}&q="+urllib.parse.quote('"'+q+'"')
    t=subprocess.run(['curl','-s','-m','60',u],capture_output=True,text=True).stdout
    try:
        d=json.loads(t,strict=False); print(q,[x['par'][0].get('page') or x['par'][0]['boxes'][0]['page'] for x in d['matches']])
    except Exception as e: print(q,e,t[:200])
