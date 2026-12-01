import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler as H, ThreadingHTTPServer as T
class S(T): request_queue_size=128
class Q(H):
    def log_message(self,*a): pass
S(('127.0.0.1',int(sys.argv[2])),partial(Q,directory=sys.argv[1])).serve_forever()
