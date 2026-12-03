import json, math
R=json.load(open('ab.json'))
for b,D in R.items():
    tot={'old':0,'new':0}; moved=[]; ag={'old':[], 'new':[]}; n=0
    for d,(o,nw) in enumerate(zip(D['old'],D['new'])):
        for i,(a,c) in enumerate(zip(o,nw)):
            n+=1
            off=lambda r: math.hypot(r[0]-r[2], r[1]-r[3])
            tot['old']+=off(a); tot['new']+=off(c)
            if a[9] is not None and a[9]>0: ag['old'].append((d,i,a[9]))
            if c[9] is not None and c[9]>0: ag['new'].append((d,i,c[9]))
            m=math.hypot(a[0]-c[0],a[1]-c[1])
            if m>0.5: moved.append((d,i,round(m,1),a[9],c[9],round(off(a)),round(off(c))))
    print(b,'shipdays',n,'keel over ground old',len(ag['old']),'new',len(ag['new']),'offsum %.0f -> %.0f'%(tot['old'],tot['new']),'moved',len(moved))
    print('   worst old', sorted(ag['old'],key=lambda x:-x[2])[:8])
    for x in sorted(moved,key=lambda x:-x[2])[:14]: print('   day %d ship %d move %.1f keel %s -> %s off %d -> %d'%x)
