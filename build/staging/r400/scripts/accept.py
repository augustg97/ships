# accept.py <score file> <capture dir> name...: accept the named CHANGED frames, each with its own reason
import sys, subprocess, datetime, os
R='/Users/augustgweon/Ships/'; S=R+'build/staging/r400/'
OLD='carried from r397 and r398, nothing of r400 reaches it: the swell lit at each pixel and the ship afloat on it (r397), type darkened to 4.5 to 1 (r398)'
NEW="the wake's waves are slopes from the dispersion and Michell's height, its foam thins into pale water, its bow wave is the size her speed gives (r400)"
def why(f):
    if f=='wake-plan': return 're-pointed: at 60 degrees down from 2600 m a wave that is a slope does not show, and the old frame watched white paint; now 800 m off her bow in daylight; '+NEW
    if f.startswith(('ship','descent','sea-magnified')): return OLD
    if f.startswith('action'): return NEW+'; no ring of stripes about any hull'
    return NEW+'; the type is r398\'s, carried'
log=S+'accepted.txt'; done=open(log).read().split() if os.path.exists(log) else []
only=set(sys.argv[3:])
for l in open(sys.argv[1]):
    p=l.split()
    if len(p)<4 or p[3]!='CHANGED' or p[0] in done or p[0] not in only: continue
    f=p[0]; subprocess.run(['cp','-c',f'{S}{sys.argv[2]}/{f}.png', f'{R}Research/baselines/frames/{f}.png'],check=True)
    open(R+'Research/baselines/FRAME-LOG.md','a').write(f"- **{datetime.datetime.now():%Y-%m-%d %H:%M}** · `{f}` — r400, predicted: {why(f)}; {p[1]}, captured one process each (run.sh) and scored with r277's offline scorer; looked at in build/staging/r400/wit/mv*.jpg\n")
    open(log,'a').write(f+'\n'); print('accepted',f,p[1])
