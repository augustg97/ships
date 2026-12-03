import sys, importlib.util, json
from pathlib import Path
spec = importlib.util.spec_from_file_location('fb', '/Users/augustgweon/Modeling Studio/tools/frame_baseline.py')
fb = importlib.util.module_from_spec(spec); sys.modules['fb'] = fb; spec.loader.exec_module(fb)
d = Path(sys.argv[1]); dd = Path(sys.argv[2]); dd.mkdir(exist_ok=True)
for p in sorted(d.glob('*.png')):
    n = p.stem; base = Path('/Users/augustgweon/Ships/Research/baselines/frames') / f'{n}.png'
    if not base.exists(): print(f'{n:24} NO BASELINE'); continue
    r = fb.compare(base, p, dd / f'{n}.png')
    flag = 'OVER' if r['changed_frac'] > 0.0005 or r['mean_abs'] > 0.15 else ''
    print(f"{n:24} {r['changed_frac']*100:.4f}%  mean {r['mean_abs']:.3f}  blank {fb.blankness(p):.3f} {flag}", flush=True)
