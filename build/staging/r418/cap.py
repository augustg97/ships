#!/usr/bin/env python3
"""r417 (from r414): capture named frames (ONLY=a,b) plus extra witness frames (EXTRA=name|path;name|path) with the tool's capture_frames."""
import sys, os, importlib.util
from pathlib import Path
spec = importlib.util.spec_from_file_location('fb', '/Users/augustgweon/Modeling Studio/tools/frame_baseline.py')
fb = importlib.util.module_from_spec(spec); sys.modules['fb'] = fb; spec.loader.exec_module(fb)
import playwright.sync_api as _p
_o = _p.Page.screenshot
_p.Page.screenshot = lambda s, **k: _o(s, **{**k, 'timeout': 240000})
out = Path(sys.argv[1]); only = [x for x in os.environ.get('ONLY', '').split(',') if x]
p = fb.Paths(Path('/Users/augustgweon/Ships')); m = dict(fb.load_manifest(p))
fr = [f for f in m['frames'] if f['name'] in only]
for e in [x for x in os.environ.get('EXTRA', '').split(';') if x]:
    n, path = e.split('|'); fr.append({'name': n, 'path': path, 'note': 'r418 witness'})
m['frames'] = fr
print(len(fr), 'frames to capture', flush=True)
m['base_url'] = os.environ.get('BASE', m['base_url']); m['ready'] = dict(m['ready'], timeout_ms=300000); names = fb.capture_frames(p, m, out)
print('captured', len(names), flush=True)
