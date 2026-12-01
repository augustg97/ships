s=open('/Users/augustgweon/Ships/build/staging/r394/audit.head.js',encoding='utf8').read()
D='/Users/augustgweon/Ships/build/staging/r394/scripts/'
a="    /* ── A-STAYSAIL-ON (round 391)"; assert s.count(a)==1
s=s.replace(a,open(D+'rule_in.js',encoding='utf8').read()+a)
b="  return { problems, checked: rows.length, rows };\n})()"; assert s.count(b)==1
s=s.replace(b,open(D+'rule_out.js',encoding='utf8').read()+b)
open('/Users/augustgweon/Ships/build/staging/r394/audit.new.js','w',encoding='utf8').write(s)
