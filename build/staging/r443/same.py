import json, sys
a, b = json.load(open(sys.argv[1])), json.load(open(sys.argv[2]))
days = diff = 0
for bid in a:
    for d in a[bid]:
        days += 1
        if a[bid][d]['pos'] != b[bid][d]['pos']:
            diff += 1; print('DIFFERS', bid, d)
print(days, 'days compared,', diff, 'differ (exact float equality on tx, tz, heading of every ship)')
