import sys; sys.path.insert(0, '/Users/augustgweon/Ships/build')
from minify import minify_js
for f in sys.argv[1:]: print(f, len(minify_js(open(f).read()).encode()))
