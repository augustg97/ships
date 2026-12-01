S='/Users/augustgweon/Ships/build/staging/r396/'
import os
allf=open(S+'order.txt').read().split(); acc=open(S+'accepted.txt').read().split()
ok=[l.split()[0] for l in open(S+'score2.out') if len(l.split())==4 and l.split()[3]=='ok']
car=[f for f in allf if f not in acc and f not in ok]
h=open(S+'handoff.md').read().rstrip('\n')
h+=f"""

**RATCHET RECEIPT (r396, 07:18).** Predicted movers: every frame with water near the eye or a laid deck in it. Live stamps 1796135266 (06:38) and 1796136560 (06:51) were read; 1796136560 is the last build.
{len(allf)} frames; {len(acc)+len(ok)} scored on this round's final code. {len(acc)} moved, all predicted, all looked at (`wit/mv1.png`, `wit/mv2.png`) and accepted with reasons in FRAME-LOG.md; the largest are action-myeongnyang 30.330% (carried from r395, where it was refused), action 10.740% and shipwright-furled 4.824%. {len(ok)} are inside the gate: {', '.join(sorted(ok))}. `ship-titanic` was captured as the 1590 globe (90.327%, a dropped script) and refused.
**CARRIED, {len(car)} frames, capture these first in r397:** {', '.join('`'+f+'`' for f in car)}. The machine ran at a load of 12-25 all round (Mail, and the system's model indexer, at 100% and 55%): a capture took 75 to 130 s and eight timed out at the screenshot's 30 s. Frames shot before the breaker law was fitted (06:41) or before `rideSea` (06:49) were thrown out and shot again as far as the clock allowed.
"""
R='/Users/augustgweon/Ships/HANDOFF.md'; cur=open(R).read(); assert '## Round 396' not in cur
open(R,'w').write(cur.rstrip('\n')+'\n'+h+'\n'); print(len(allf),len(acc),len(ok),len(car)); print(car)
