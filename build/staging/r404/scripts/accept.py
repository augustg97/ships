# accept.py <score file> <capture dir> name...: accept the named CHANGED/new frames, each with its own reason (r404)
import sys, subprocess, datetime, os
R='/Users/augustgweon/Ships/'; S=R+'build/staging/r404/'
WHY={
 'action-night':"r404: a new frame. The fireships at 00:30 on 7 August 1588, the sun 22 degrees under the horizon; the sky, the water, the land and the ships are moonlit together",
 'action-salamis':"r404, a correction: the sun is the day's at its hour, 09:30 on 21 September 480 BC at 37.95 N, 40 degrees up at bearing 128 (it was 48 degrees up in the north-west, a direction the sun never has there); the glitter now lies ahead of a camera looking ESE",
 'action-gravelines':"r404, a correction: the record gives no hour, so the fallback 10:00 is drawn and the card says so; the sun is 48 degrees up at bearing 134 (it was the same height in the north-west), so the ships and the coast are lit from the south-east",
 'action-lepanto':"r404, a correction: 13:30 on 17 October 1571 (Gregorian) at 38.4 N, the sun 38 degrees up in the SSW, behind a camera to the south; the hills' near faces take the light",
 'action-myeongnyang':"r404, a correction: 09:30 on 26 October 1597 at 34.6 N, the sun 31 degrees up at bearing 136",
 'sea-ever-given':"carried from r403 and predicted there: the sun's colour by its height (sunTint); the whole frame warms by under a level and a half (red +0.8, blue -1.5 on the mean, at most 10 levels), sky and hull alike; nothing of r404 reaches the Sea view (wit/seg-diff.jpg)",
 'action':"r404, a correction: the default battle's first day has its own sun (fallback 10:00, card says so); it was 48 degrees up in the north-west",
}
log=S+'accepted.txt'; done=open(log).read().split() if os.path.exists(log) else []
only=set(sys.argv[3:])
for l in open(sys.argv[1]):
    p=l.split()
    if len(p)<3 or p[0] in done or p[0] not in only or not ('CHANGED' in p or 'BASELINE' in p): continue
    f=p[0]; assert f in WHY, f
    subprocess.run(['cp','-c',f'{S}{sys.argv[2]}/{f}.png', f'{R}Research/baselines/frames/{f}.png'],check=True)
    open(R+'Research/baselines/FRAME-LOG.md','a').write(f"- **{datetime.datetime.now():%Y-%m-%d %H:%M}** · `{f}` — {WHY[f]}; {p[1] if p[1]!='NO' else 'no baseline before'}, captured one process each (run-skip.sh) and scored with r277's offline scorer; looked at in build/staging/r404/run1/{f}.png\n")
    open(log,'a').write(f+'\n'); print('accepted',f,p[1])
