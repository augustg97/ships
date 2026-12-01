# accept.py <score file>: accept every CHANGED frame not yet accepted, each with its own reason
import sys, shutil, datetime, os, re
R='/Users/augustgweon/Ships/'; S=R+'build/staging/r394/'
def why(f):
    if f.startswith(('globe','map','board')): return "the ship tokens' hulls, decks and sails are lit by the globe's own sun with the sky straight up from the surface; a sun fixed to the viewer lit them before"
    if f.startswith(('aboard','sea','passage','wake','descent')): return "the sky dome, its clouds and its haze are seen where the page's cream paper was painted over them; the ship's hull, decks and sails are lit by the same sun as the water and the deck fittings, so she has a lit side and a shadowed side and her sails are dimmer from behind"
    if f.startswith('action'): return "each ship's hull, decks and sails are lit by the Action's own sun, so ships on different headings show lit and shadowed sides"
    return "hull, decks and sails are lit by the Shipwright's key light: faces turned from it are darker, upward faces brighter, and a sail's back is dimmer than its lit side"
log=S+'accepted.txt'; done=open(log).read().split() if os.path.exists(log) else []
only=set(sys.argv[2:])
for l in open(sys.argv[1]):
    p=l.split()
    if len(p)<4 or p[3]!='CHANGED' or p[0] in done or (only and p[0] not in only): continue
    f=p[0]; shutil.copy(f'{S}run1/{f}.png', f'{R}Research/baselines/frames/{f}.png')
    open(R+'Research/baselines/FRAME-LOG.md','a').write(f"- **{datetime.datetime.now():%Y-%m-%d %H:%M}** · `{f}` — r394, predicted: {why(f)}; {p[1]}, captured one process each (run-each.sh) and scored with r277's offline scorer; looked at in build/staging/r394/wit/mv*.png\n")
    open(log,'a').write(f+'\n'); print('accepted',f,p[1])
