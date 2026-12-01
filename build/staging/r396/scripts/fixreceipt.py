import re
S='/Users/augustgweon/Ships/build/staging/r396/'; R='/Users/augustgweon/Ships/HANDOFF.md'; t=open(R).read()
acc=open(S+'accepted.txt').read().split(); ok=[l.split()[0] for l in open(S+'score2.out') if len(l.split())==4 and l.split()[3]=='ok' and l.split()[0] not in acc]
def rep(p,n):
    global t
    t,k=re.subn(p,n,t); assert k==1,(p,k)
rep(r"66 frames; 50 scored on this round's final code",f"66 frames; {len(acc)+len(ok)} scored on this round's final code")
rep(r"26 are inside the gate: [^\n.]*\.",f"{len(ok)} are inside the gate: {', '.join(sorted(ok))}.")
open(R,'w').write(t); print(len(acc),len(ok),ok)
