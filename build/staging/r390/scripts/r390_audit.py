s=open('/Users/augustgweon/Ships/build/staging/r390/audit.head.js',encoding='utf8').read()
r=open('/Users/augustgweon/Ships/build/staging/r390/scripts/rule.js',encoding='utf8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
rep("      if (!(H.build === 'iron' || H.build === 'steel') && H.islands && H.channels && !H.standing) say(", r+"      if (!(H.build === 'iron' || H.build === 'steel') && H.islands && H.channels && !H.standing) say(")
rep("'Fore topgallant stay': [0, 4.5, 'bees']","'Fore topgallant stay': [0, 4.5, 'jibBoom']")
rep("          if (where === 'bees' && sprit) {","""          if (where === 'jibBoom') { let d = Infinity, w = null; g.traverse(q => { if (q.isMesh && q.userData.spritPart && q.userData.spritPart.kind === 'jibBoom') w = q; }); if (w) { const A = w.geometry.attributes.position, M = new THREE.Matrix4().multiplyMatrices(invS, w.matrixWorld), t = new THREE.Vector3(); let mx = Infinity; for (let k = 0; k < A.count; k++) { t.fromBufferAttribute(A, k).applyMatrix4(M); mx = Math.min(mx, t.x); d = Math.min(d, t.distanceTo(E)); } if (E.x - mx > 1.2) d = Infinity; } if (!(d < 0.6)) say(v.id, 'a stay made fast to nothing', `${n}: it does not reach the jib-boom's end`); }
          if (where === 'bees' && sprit) {""")
rep("          let lo = P[0]; for (const q of P) if (q.y < lo.y) lo = q;\n          const { p } = near([lo.x, lo.y, lo.z]);","          /* r390: the fore tack goes down to its boomkin, before the stem, and comes back up over the bulkhead to its pin */\n          const PB = H.spritGear && tagOf(o).key === 'tack' ? P.filter(q => q.x > H.stem.fpX) : P;\n          let lo = PB[0]; for (const q of PB) if (q.y < lo.y) lo = q;\n          const { p } = near([lo.x, lo.y, lo.z]);")
# berths
rep("  return { problems, checked: rows.length, rows };","""  /* ── A-BERTH (round 390): NO SHIP IN THE SHIPWRIGHT'S LINE REACHES INTO THE NEXT. Each hull is built and its whole reach, spars
     and all, is laid at its own berth; the 74's jib-boom went 3.2 m into the Indiaman's stern. */
  if (typeof SW !== 'undefined' && SW.layout && SW.layout.length > 2) {
    let pr = null;
    for (const e of SW.layout) { let g; try { g = SHIPS_HULL.buildShip(e.v.hull, { fine: true }); } catch (err) { say(e.id, 'a berth that cannot be measured', err.message); pr = null; continue; }
      g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g), lo = e.x + b.min.x, hi = e.x + b.max.x;
      if (pr && lo - pr.hi < 2) say(e.id, "a ship that reaches into the next berth", `${(lo - pr.hi).toFixed(1)} m clear of ${pr.id}`);
      pr = { hi, id: e.id }; }
  }
  return { problems, checked: rows.length, rows };""")
open('/Users/augustgweon/Ships/build/staging/r390/audit.new.js','w',encoding='utf8').write(s)
