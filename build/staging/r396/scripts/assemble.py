import os,shutil,re
S='/Users/augustgweon/Ships/build/staging/r396/'
old={'shipwright','shipwright-furled','shipwright-ahead','ship-dhow','ship-slave-ship','ship-wyoming','ship-treasure','aboard-clipper','aboard','passage-sahul','sea-dugout-floor','sea-ever-given','action','action-gravelines','action-salamis','action-lepanto','action-myeongnyang'}
for d,skip in (('run2/',old),('run3/',set())):
    for f in sorted(os.listdir(S+d)):
        n=f[:-4]
        if f.endswith('.png') and n not in skip and os.path.getsize(S+d+f)>100000 and not os.path.exists(S+'runF/'+f): os.link(S+d+f,S+'runF/'+f); print(n,end=' ')
print()
