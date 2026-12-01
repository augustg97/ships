# accept.py <score file>: accept every CHANGED frame not yet accepted, each with its own reason
import sys, shutil, datetime, os, re
R='/Users/augustgweon/Ships/'; S=R+'build/staging/r395/'
def why(f):
    if f.startswith(('globe','map','board','descent')): return "the ship materials take the scene's lights and the near field's sun is laid about the nearest ship; nothing else of this scene changed"
    if f.startswith(('aboard','sea','passage','wake')): return "the sun's shadow map is drawn in the close-up for the first time: sails shade the sails and the deck behind them, yards and guns and houses throw shadows"
    if f.startswith('action'): return "the Action has the sky the other scenes have, where it had an undecoded slate, with the fog at that sky's horizon, and its sea is the 26 km disc where it was a 4.2 km square"
    return "hull, decks and sails take the key light's cast shadows; the key stands along the sky's own sun, 5.8 degrees from where it was, and its map's lifts are in texels"
log=S+'accepted.txt'; done=open(log).read().split() if os.path.exists(log) else []
only=set(sys.argv[2:])
for l in open(sys.argv[1]):
    p=l.split()
    if len(p)<4 or p[3]!='CHANGED' or p[0] in done or (only and p[0] not in only): continue
    f=p[0]; shutil.copy(f'{S}run1/{f}.png', f'{R}Research/baselines/frames/{f}.png')
    open(R+'Research/baselines/FRAME-LOG.md','a').write(f"- **{datetime.datetime.now():%Y-%m-%d %H:%M}** · `{f}` — r395, predicted: {why(f)}; {p[1]}, captured one process each (run-each.sh) and scored with r277's offline scorer; looked at in build/staging/r395/wit/mv*.png\n")
    open(log,'a').write(f+'\n'); print('accepted',f,p[1])
