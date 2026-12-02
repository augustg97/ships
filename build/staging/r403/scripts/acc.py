# accept.py <score file> <capture dir> name...: accept the named CHANGED frames, each with its own reason
import sys, subprocess, datetime, os
R='/Users/augustgweon/Ships/'; S=R+'build/staging/r403/'
CARRIED=set('ship-container ship-galleass ship-panokseon ship-sekibune ship-usv ship-great-eastern ship-titanic ship-yamato ship-carrier'.split())
WHY=open('/Users/augustgweon/Ships/build/staging/r403/why.txt').read().strip() if os.path.exists('/Users/augustgweon/Ships/build/staging/r403/why.txt') else ''
OLD='carried from r401 and predicted there: the water reflects the drawn sky and the sun by Cox and Munk, one air, the tabs stand level, the list of voyages ends above the era bar'
def why(f):
    if f=='sea-sundown': return 'r403: a new frame'
    if f.startswith('ship-') and f in CARRIED: return OLD
    if f=='aboard-off': return "r403, predicted: the sun is 9 degrees under the horizon, and the low sky toward it takes the twilight's warm glow (dusk() in ATMO); 0.034% of pixels, the horizon band only"
    if f=='aboard-yamato': return "r403, a correction: the sun is 19 degrees under the horizon and the aureole is no longer drawn round it (beam = dusk x key); until r403 it lit the night sky over Kyushu's hills, 10 levels brighter on the sun's side"
    return WHY
log=S+'accepted.txt'; done=open(log).read().split() if os.path.exists(log) else []
only=set(sys.argv[3:])
for l in open(sys.argv[1]):
    p=l.split()
    if len(p)<3 or p[0] in done or p[0] not in only or not ('CHANGED' in p or 'BASELINE' in p): continue
    f=p[0]; subprocess.run(['cp','-c',f'{S}{sys.argv[2]}/{f}.png', f'{R}Research/baselines/frames/{f}.png'],check=True)
    open(R+'Research/baselines/FRAME-LOG.md','a').write(f"- **{datetime.datetime.now():%Y-%m-%d %H:%M}** · `{f}` — {why(f)}; {p[1] if p[1]!='NO' else 'no baseline before'}, captured one process each (run-skip.sh) and scored with r277's offline scorer; looked at in build/staging/r403/wit/{'carried.jpg' if f in CARRIED else 'mv*.jpg'}\n")
    open(log,'a').write(f+'\n'); print('accepted',f,p[1])
