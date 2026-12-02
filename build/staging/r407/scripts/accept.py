# accept.py <score file> <capture dir> name...: accept the named CHANGED/new frames, each with its own reason (r407)
import sys, subprocess, datetime, os
R='/Users/augustgweon/Ships/'; S=R+'build/staging/r407/'
WHY={
 'action-lepanto':"r407: the land past the fine shore patch is drawn from the new 150 m wide patch (shore.wide); the frame moves only in a band on the horizon, where the hills beyond the patch's edge stood as sea before (wit/ba-action4.jpg, the difference x8)",
 'action-gravelines':"r407: the wide shore patch draws the Flemish coast past the fine patch's edge; the frame moves only in a line on the horizon (wit/ba-action4.jpg)",
 'action-myeongnyang':"r407: the wide shore patch draws the far islands and hills past the fine patch's edge; the frame moves only on the horizon (wit/ba-action4.jpg)",
 'action-salamis':"r407: the wide shore patch draws the Attic and Megarian hills past the fine patch's edge; the frame moves only on the horizon (wit/ba-action4.jpg)",
 'action-night':"r407: the wide shore patch draws the Flemish coast past the fine patch's edge; at 23:30 the frame moves only in a line on the horizon (wit/ba-action-rest.jpg)",
}
log=S+'accepted.txt'; done=open(log).read().split() if os.path.exists(log) else []
only=set(sys.argv[3:])
for l in open(sys.argv[1]):
    p=l.split()
    if len(p)<3 or p[0] in done or p[0] not in only or not ('CHANGED' in p or 'BASELINE' in p): continue
    f=p[0]; assert f in WHY, f
    subprocess.run(['cp','-c',f'{S}{sys.argv[2]}/{f}.png', f'{R}Research/baselines/frames/{f}.png'],check=True)
    open(R+'Research/baselines/FRAME-LOG.md','a').write(f"- **{datetime.datetime.now():%Y-%m-%d %H:%M}** · `{f}` — {WHY[f]}; {p[1] if p[1]!='NO' else 'no baseline before'}, captured one process each (run-skip.sh) and scored with r277's offline scorer; looked at in build/staging/r407/run1/{f}.png\n")
    open(log,'a').write(f+'\n'); print('accepted',f,p[1])
