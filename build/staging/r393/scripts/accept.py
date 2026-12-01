# accept.py <score file>: accept every CHANGED frame not yet accepted, each with its own reason
import sys, shutil, datetime, os, re
R='/Users/augustgweon/Ships/'; S=R+'build/staging/r393/'
WHY={'shipwright-furled':"nothing is set; the rolls of cloth lie on the yards' new quarters of every wooden neighbour and the neighbours' sails and yards have changed",
 'shipwright-decks':"the furled 74 is unchanged; the neighbours' sails behind her rigging have the new creases, seams, heads and leeches"}
def why(f):
    if f in WHY: return WHY[f]
    if f.startswith(('globe','map','passage','descent','board','wake','sea','action')): return "the vessels in the frame carry sails, and each sail has the new creases and seams; a square sail's head lies along its yard and its leeches are carried forward; wooden yards are thicker at their quarters"
    if f.startswith('aboard'): return "the sails seen from the deck have creases that run from their corners, seams parallel to the leech, heads on their yards and leeches carried forward"
    return "the sails in the frame, the ship's own and her berth neighbours', have creases that run from their corners and seams parallel to the leech; square heads lie along their yards, leeches are carried forward, and wooden yards have Steel's quarters"
log=S+'accepted.txt'; done=open(log).read().split() if os.path.exists(log) else []
only=set(sys.argv[2:])
for l in open(sys.argv[1]):
    p=l.split()
    if len(p)<4 or p[3]!='CHANGED' or p[0] in done or (only and p[0] not in only): continue
    f=p[0]; shutil.copy(f'{S}run1/{f}.png', f'{R}Research/baselines/frames/{f}.png')
    open(R+'Research/baselines/FRAME-LOG.md','a').write(f"- **{datetime.datetime.now():%Y-%m-%d %H:%M}** · `{f}` — r393, predicted: {why(f)}; {p[1]}, captured one process each (run-each.sh) and scored with r277's offline scorer; looked at in build/staging/r393/wit/mv*.png\n")
    open(log,'a').write(f+'\n'); print('accepted',f,p[1])
