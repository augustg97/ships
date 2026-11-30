p='/Users/augustgweon/Ships/build/staging/r382/scripts/r382_edit.py'; t=open(p).read()
def s(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a); t=t.replace(a,b)
s("Math.max(0, Math.abs(q[2]) - 0.018)]); };","Math.max(0, Math.abs(q[2]) - 0.032)]); };")
s("""Falconer (1769, BOAT): a boat's parts are its timbers, its thwarts ("the seats or benches whereon the rowers sit"),
 * its gunwale and its bottom boards. Ribs, gunwale""","""Falconer (1769, BOAT, pl. III fig. 2) marks the rowers' thwarts in a boat's plan. Ribs, gunwale""")
open(p,'w').write(t)
p='/Users/augustgweon/Ships/build/staging/r382/scripts/r382_audit.py'; t=open(p).read()
a="open(R+'Research/audit-hulls.js','w')"
assert t.count(a)==1
t=t.replace(a,'''s("    /* ── A-STERN-ON-FACE (round 355)","""    /* ── A-BOAT-INSIDE (round 382): AN OPEN BOAT HAS AN INSIDE. The skid boat was a shell drawn on its outer face only, so
       from above it was one curved plank and the deck showed through it. TEST on every skid boat (userData.skidBoat), from
       the BUILT scene, with the materials' own sides: rays straight down at seven stations and three breadths inside the
       gunwale meet some part of the boat before they pass its keel; the boat has at least three thwarts, each within
       3 cm of both sides of the shell, and none outside it. */
    g.traverse(bm => { if (!bm.userData || !bm.userData.skidBoat) return;
      g.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), bb = new THREE.Box3().setFromObject(bm).applyMatrix4(inv);
      const down = new THREE.Vector3(0, -1, 0).transformDirection(g.matrixWorld), Lb = bb.max.x - bb.min.x, Bb = bb.max.z - bb.min.z, zc = (bb.max.z + bb.min.z) / 2;
      let miss = 0, n = 0;
      for (let i = 0; i < 7; i++) for (const w of [-0.5, 0, 0.5]) { const o = new THREE.Vector3(bb.min.x + Lb * (0.2 + 0.1 * i), bb.max.y + 0.5, zc + w * 0.55 * Bb).applyMatrix4(g.matrixWorld); n++;
        if (!new THREE.Raycaster(o, down).intersectObject(bm, true).length) miss++; }
      if (miss) say(v.id, 'a boat you can see through', `${miss} of ${n} rays from above pass through the skid boat`);
      const th = bm.children.filter(c => c.name === 'boat-thwart');
      if (th.length < 3) say(v.id, 'a boat with no thwarts', `${th.length}`);
      for (const t of th) { const tb = new THREE.Box3().setFromObject(t).applyMatrix4(inv), yM = (tb.max.y + tb.min.y) / 2, xM = (tb.max.x + tb.min.x) / 2;
        const keep = bm.material; bm.material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
        const h = new THREE.Raycaster(new THREE.Vector3(xM, yM, zc).applyMatrix4(g.matrixWorld), new THREE.Vector3(0, 0, 1).transformDirection(g.matrixWorld)).intersectObject(bm, false); bm.material = keep;
        if (!h.length) { say(v.id, 'a thwart outside its boat', `x ${xM.toFixed(2)}`); continue; }
        const gap = h[0].point.clone().applyMatrix4(inv).z - tb.max.z;
        if (gap > 0.03 || gap < -0.03) say(v.id, 'a thwart that does not meet the boat\\'s side', `x ${xM.toFixed(2)}: ${gap.toFixed(3)} m short`); } });
    /* ── A-STERN-ON-FACE (round 355)""")
open(R+'Research/audit-hulls.js','w')''')
open(p,'w').write(t)
