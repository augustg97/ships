import sys
s=open(sys.argv[1],encoding='utf8').read()
rule=open('/Users/augustgweon/Ships/build/staging/r393/scripts/rule.js',encoding='utf8').read().replace("        if (typeof CLOTH_REPORT !== 'undefined') CLOTH_REPORT.push([v.id, kd, (w / br * 100).toFixed(2), b]);\n","")
a="    /* ── A-STAYSAIL-ON (round 391)"
assert s.count(a)==1
open(sys.argv[2],'w',encoding='utf8').write(s.replace(a,rule+a))
