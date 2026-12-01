# accept.py <score file> name...: accept the named CHANGED frames, each with its own reason
import sys, shutil, datetime, os
R='/Users/augustgweon/Ships/'; S=R+'build/staging/r398/'
def why(f):
    t='every faint and brass token of type darkened to 4.5 to 1 on its ground, and the selected era on paper in place of navy'
    if f.startswith('action'): return 'the sun\'s shadows on the ships and the water, a wake from each hull with way on, the ripple kept to the pixel law, no two hulls in one water; '+t
    if f in ('descent','descent-high','descent-coast','sea-magnified','wake-plan') or f.startswith('ship'): return t+'; with it the changes of r397 that this frame was carried for (the swell lit at each pixel, the ship afloat on it)'
    return t
log=S+'accepted.txt'; done=open(log).read().split() if os.path.exists(log) else []
only=set(sys.argv[2:])
for l in open(sys.argv[1]):
    p=l.split()
    if len(p)<4 or p[3]!='CHANGED' or p[0] in done or p[0] not in only: continue
    f=p[0]; shutil.copy(f'{S}done2/{f}.png', f'{R}Research/baselines/frames/{f}.png')
    open(R+'Research/baselines/FRAME-LOG.md','a').write(f"- **{datetime.datetime.now():%Y-%m-%d %H:%M}** · `{f}` — r398, predicted: {why(f)}; {p[1]}, captured one process each (run.sh) and scored with r277's offline scorer; looked at in build/staging/r398/wit/mv*.png\n")
    open(log,'a').write(f+'\n'); print('accepted',f,p[1])
