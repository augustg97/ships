# accept.py <score file> <capture dir> name...: accept the named CHANGED/new frames, each with its own reason (r405)
import sys, subprocess, datetime, os
R='/Users/augustgweon/Ships/'; S=R+'build/staging/r405/'
WHY={
 'action':"r405, a correction: the default battle's first day, 30 July 1588, has its recorded hour, three in the afternoon, when Howard 'descried the Spanish fleet' (Howard to Walsyngham, 21 July OS, Laughton vol. 1 p. 288); the sun is 43 degrees up in the WSW, so the sails are lit from the other side. It was the 10:00 fallback, the sun in the SE (wit/ba-action.jpg)",
 'action-gravelines':"r405, a correction: Gravelines is drawn at nine in the morning, Wynter's hour (Laughton vol. 2 p. 10), and the chip says 'contested' because Medina Sidonia's diary has the attack begin at daybreak; the sun is 40 degrees up in the ESE (it was the 10:00 fallback, 48 degrees up in the SE) (wit/ba-action-gravelines.jpg)",
 'action-night':"r405, a correction: the fireships came down on the night of Sunday 28 July OS, 7 to 8 August NS, at eleven (the Declaration) or about midnight (Howard, Tomson); drawn at 23:30 on 7 August, marked contested. It was 00:30 on 7 August, the night before. The sun is 22 degrees under at both hours; the frame changes in the card's text and the moonlit sky (wit/ba-action-night.jpg)",
}
log=S+'accepted.txt'; done=open(log).read().split() if os.path.exists(log) else []
only=set(sys.argv[3:])
for l in open(sys.argv[1]):
    p=l.split()
    if len(p)<3 or p[0] in done or p[0] not in only or not ('CHANGED' in p or 'BASELINE' in p): continue
    f=p[0]; assert f in WHY, f
    subprocess.run(['cp','-c',f'{S}{sys.argv[2]}/{f}.png', f'{R}Research/baselines/frames/{f}.png'],check=True)
    open(R+'Research/baselines/FRAME-LOG.md','a').write(f"- **{datetime.datetime.now():%Y-%m-%d %H:%M}** · `{f}` — {WHY[f]}; {p[1] if p[1]!='NO' else 'no baseline before'}, captured one process each (run-skip.sh) and scored with r277's offline scorer; looked at in build/staging/r405/run1/{f}.png\n")
    open(log,'a').write(f+'\n'); print('accepted',f,p[1])
