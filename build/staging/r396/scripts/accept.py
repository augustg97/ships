# accept.py <score file> name...: accept the named CHANGED frames, each with its own reason
import sys, shutil, datetime, os
R='/Users/augustgweon/Ships/'; S=R+'build/staging/r396/'
def why(f):
    if f.startswith(('globe','map','board')): return "the token's laid deck has filtered seams where it had dots; nothing else of this scene changed"
    if f.startswith(('aboard','sea','passage','wake','descent')): return "the water takes the ship's shadow, whitecaps cover the share of the sea Monahan and O'Muircheartaigh measured, laid decks have filtered seams, and each hull rides the water drawn under her (rideSea), which moves her up or down and turns her pitch and roll to their own axes"
    if f.startswith('action'): return "the sea ends at the shore's raster and the land no longer fights it; a polder is not drawn as sea; whitecaps cover their measured share; the water has the wind the ships sail in"
    return "the water takes the ship's shadow, whitecaps cover their measured share, and laid decks have filtered seams where they had dots"
log=S+'accepted.txt'; done=open(log).read().split() if os.path.exists(log) else []
only=set(sys.argv[2:])
for l in open(sys.argv[1]):
    p=l.split()
    if len(p)<4 or p[3]!='CHANGED' or p[0] in done or p[0] not in only: continue
    f=p[0]; shutil.copy(f'{S}runF/{f}.png', f'{R}Research/baselines/frames/{f}.png')
    open(R+'Research/baselines/FRAME-LOG.md','a').write(f"- **{datetime.datetime.now():%Y-%m-%d %H:%M}** · `{f}` — r396, predicted: {why(f)}; {p[1]}, captured one process each (run2.sh) and scored with r277's offline scorer; looked at in build/staging/r396/wit/mv*.png\n")
    open(log,'a').write(f+'\n'); print('accepted',f,p[1])
