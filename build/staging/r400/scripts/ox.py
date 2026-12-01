import oxipng,sys,os,time
p=sys.argv[1]; b=open(p,'rb').read()
for lv in (1,2,3):
    t=time.time(); o=oxipng.optimize_from_memory(b,level=lv); print(lv,len(b),len(o),round(time.time()-t,2))
