import json
p='/Users/augustgweon/Ships/web/data/battles.json'; B=json.loads(open(p).read()); n=0
for b in B['battles']:
    for sh in [b.get('shore')]+(b.get('shores') or []):
        if not sh or 'cliffFace' not in sh: continue
        cf=sh['cliffFace']
        add=(f" r454: the sea cliffs OpenStreetMap maps (natural=cliff) are drawn as faces by Research/cliff-steepen.py: SRTM smears a "
             f"vertical face over 4-6 cells, and the pass carries the ground behind each cliff out to its mapped top edge "
             f"({cf['raisedCells']} cells raised) and lowers the smear between its foot and the water to a 1 m beach "
             f"({cf['footHa']} ha). It acts only where the water is within 120 m of the line and the ground behind stands as a face; "
             f"a stepped cliff (two mapped lines) and every cliff inland are left as SRTM has them. No cell changes between land and water.")
        if sh.get('provenance'):
            if 'r454' not in sh['provenance']: sh['provenance'] += add; n+=1
        else:
            sh['cliffFace']['note'] = add.strip()
open(p,'w').write(json.dumps(B,separators=(',',':'),ensure_ascii=False)); print(n,'provenances extended')
