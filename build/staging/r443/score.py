import sys, importlib.util, json
from pathlib import Path
spec = importlib.util.spec_from_file_location('fb', '/Users/augustgweon/Modeling Studio/tools/frame_baseline.py')
fb = importlib.util.module_from_spec(spec); sys.modules['fb'] = fb; spec.loader.exec_module(fb)
m = json.load(open('/Users/augustgweon/Ships/Research/baselines/frames.json')); th = m.get('thresholds', {})
print('thresholds', th)
for n in sys.argv[1:]:
    r = fb.compare(Path('/Users/augustgweon/Ships/Research/baselines/frames')/f'{n}.png', Path('after')/f'{n}.png', Path('diff')/f'{n}.png')
    print(f"{n:24} {r['changed_frac']*100:.4f}%  mean {r['mean_abs']:.3f}  blank {fb.blankness(Path('after')/f'{n}.png'):.3f}")
