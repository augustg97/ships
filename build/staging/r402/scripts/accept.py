# accept.py <score file> <capture dir> name...: accept the named CHANGED frames, each with its own reason
import sys, subprocess, datetime, os
R='/Users/augustgweon/Ships/'; S=R+'build/staging/r402/'
OLD='carried from r401 and predicted there: the water reflects the drawn sky and the sun by Cox and Munk, one air, the tabs stand level, the list of voyages ends above the era bar'
def why(f):
    if f in ('descent-coast','aboard-coast'): return "r402, predicted: the land has its climate's cover, its coast is the curve of one surface and it is lit by the scene's sun"
    if f in ('sea-magnified','descent-high'): return "r402, predicted: the map's crests whiten by the measured share for the wind and not at a fixed height, and the sun on them is the close-up's; the columns of dots are gone"
    if f=='coast-desert': return 'r402: a new frame'
    if f.startswith(('aboard','sea','passage','wake','descent')): return "r402, predicted: the land in it has its climate's cover and the scene's sun"
    return OLD
log=S+'accepted.txt'; done=open(log).read().split() if os.path.exists(log) else []
only=set(sys.argv[3:])
for l in open(sys.argv[1]):
    p=l.split()
    if len(p)<3 or p[0] in done or p[0] not in only or not ('CHANGED' in p or 'BASELINE' in p): continue
    f=p[0]; subprocess.run(['cp','-c',f'{S}{sys.argv[2]}/{f}.png', f'{R}Research/baselines/frames/{f}.png'],check=True)
    open(R+'Research/baselines/FRAME-LOG.md','a').write(f"- **{datetime.datetime.now():%Y-%m-%d %H:%M}** · `{f}` — {why(f)}; {p[1] if p[1]!='NO' else 'no baseline before'}, captured one process each (run-skip.sh) and scored with r277's offline scorer; looked at in build/staging/r402/wit/mv*.jpg\n")
    open(log,'a').write(f+'\n'); print('accepted',f,p[1])
