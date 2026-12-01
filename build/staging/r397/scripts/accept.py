# accept.py <score file> name...: accept the named CHANGED frames, each with its own reason
import sys, shutil, datetime, os
R='/Users/augustgweon/Ships/'; S=R+'build/staging/r397/'
def why(f):
    if f.startswith('action'): return "the day's own sea (wind, fetch and depth) in place of the 7 m/s ocean's, the ships floated on it, water to the horizon, the gauge chip readable"
    if f.startswith(('aboard','sea','passage','wake','descent')): return "the swell is lit and broken at each pixel, a crest has ends, and each hull rides that water; carried r396 changes (her shadow on the water, rideSea) with it where the frame was carried"
    return "the swell is lit and broken at each pixel, the water about the ship is a mesh from 2 m, a crest has ends, and the ship is floated on her own heading with her roll the right way over"
log=S+'accepted.txt'; done=open(log).read().split() if os.path.exists(log) else []
only=set(sys.argv[2:])
for l in open(sys.argv[1]):
    p=l.split()
    if len(p)<4 or p[3]!='CHANGED' or p[0] in done or p[0] not in only: continue
    f=p[0]; shutil.copy(f'{S}run2/{f}.png', f'{R}Research/baselines/frames/{f}.png')
    open(R+'Research/baselines/FRAME-LOG.md','a').write(f"- **{datetime.datetime.now():%Y-%m-%d %H:%M}** · `{f}` — r397, predicted: {why(f)}; {p[1]}, captured one process each (run.sh) and scored with r277's offline scorer; looked at in build/staging/r397/wit/mv*.png\n")
    open(log,'a').write(f+'\n'); print('accepted',f,p[1])
