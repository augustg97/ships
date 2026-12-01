import sys
p=sys.argv[1]; t=open(p).read()
a="""    globeLight();
    renderer.render(scene, camera);                    // 2. the Earth, where it projects
"""
assert t.count(a)==1
t=t.replace(a,"""    globeLight();
    /* ⚠ a scene.background that is a colour makes three.js clear the COLOUR buffer whatever autoClear says
       (forceClear), so the paper set behind the globe painted out the sky of pass 1 in every close-up (r394). */
    const paperBg = scene.background; scene.background = null;
    renderer.render(scene, camera);                    // 2. the Earth, where it projects
    scene.background = paperBg;
""")
open(p,'w').write(t)
