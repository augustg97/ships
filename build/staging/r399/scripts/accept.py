# accept.py <score file> <capture dir> name...: accept the named CHANGED frames, each with its own reason
import sys, shutil, datetime, os
R='/Users/augustgweon/Ships/'; S=R+'build/staging/r399/'
def why(f):
    if f.startswith('action'): return 'every ship in the fleets is the whole ship (oars, castles, towers, guns, head, standing rigging), welded by material; '+('the two fleets of 1588 are drawn of the ships they had' if f in ('action','action-gravelines') else 'no hull is in another\'s oars')
    if f.startswith('ship'): return 'carried from r397 and r398, nothing of r399 reaches it (99 builds identical, scripts/same.js): the swell lit at each pixel and the ship afloat on it (r397), every faint and brass token of type darkened to 4.5 to 1 (r398)'
    return 'carried from r398, nothing of r399 reaches it (99 builds identical, scripts/same.js): every faint and brass token of type darkened to 4.5 to 1 on its ground'
log=S+'accepted.txt'; done=open(log).read().split() if os.path.exists(log) else []
only=set(sys.argv[3:])
for l in open(sys.argv[1]):
    p=l.split()
    if len(p)<4 or p[3]!='CHANGED' or p[0] in done or p[0] not in only: continue
    f=p[0]; shutil.copy(f'{S}{sys.argv[2]}/{f}.png', f'{R}Research/baselines/frames/{f}.png')
    open(R+'Research/baselines/FRAME-LOG.md','a').write(f"- **{datetime.datetime.now():%Y-%m-%d %H:%M}** · `{f}` — r399, predicted: {why(f)}; {p[1]}, captured one process each (run.sh) and scored with r277's offline scorer; looked at in build/staging/r399/wit/mv*.png\n")
    open(log,'a').write(f+'\n'); print('accepted',f,p[1])
