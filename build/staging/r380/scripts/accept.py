import sys, shutil, datetime
src, f, pct, why, wit = sys.argv[1:6]
R = '/Users/augustgweon/Ships/'
shutil.copy(f'{R}build/staging/r380/{src}/{f}.png', f'{R}Research/baselines/frames/{f}.png')
open(f'{R}Research/baselines/FRAME-LOG.md', 'a').write(f"- **{datetime.datetime.now():%Y-%m-%d %H:%M}** · `{f}` — r380, predicted: {why}; {pct}, captured one process each (run-each.sh) and scored with r277's offline scorer; build/staging/r380/wit/{wit}\n")
print('accepted', f)
