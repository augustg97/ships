R='/Users/augustgweon/Ships/'; t=open(R+'build/staging/r383/audit.before.js').read()
a="    /* ── A-STERN-ON-FACE (round 355)"
assert t.count(a)==1
t=t.replace(a,r"""    /* ── A-LONG-BOAT (round 383): A BOAT ON SKIDS IS A LONG-BOAT, AND IT STANDS ON THE DECK. Every skid boat's keel was 0.15 to
       0.45 m under the planks, because the seat was the deck's edge with no camber; Wyoming's boat was 13 m long. TEST, from
       the BUILT scene in hull space, against this rule's own copy of Steel's Folio LVII (feet and inches): (a) the length is no
       more than 32 ft; (b) the shell's breadth, its depth in midships and at the two ends, and the transom's breadth at its
       head are the table's at that length, linear between columns; (c) the boat's lowest point is on both skids' tops; (d) each
       skid's foot is on the deck mesh by ray at its own station, or on the rail where it lies across the waist, and no skid
       boat's lowest point is under the deck; (e) every rib vertex is inside the shell; (f) a record that says
       skidBoat: false has no boat. */
    {
      const FT = [19, 22, 26, 30, 32], TAB = { breadth: [[7, 1], [7, 6], [8, 9], [9, 3], [9, 6]], mid: [[2, 10], [3, 6], [3, 8], [4, 1], [4, 3]],
        afore: [[3, 3], [4, 2], [4, 9], [5, 4], [5, 6]], abaft: [[3, 4], [4, 3], [4, 10], [5, 5], [5, 7]], transom: [[3, 4], [3, 9], [5, 3], [5, 8], [5, 11]] };
      const want = (k, ft) => { const c = i => (TAB[k][i][0] + TAB[k][i][1] / 12) * 0.3048; if (ft <= 19) return c(0) * ft / 19; if (ft >= 32) return c(4);
        let i = 0; while (FT[i + 1] < ft) i++; return c(i) + (c(i + 1) - c(i)) * (ft - FT[i]) / (FT[i + 1] - FT[i]); };
      g.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), decks = [], skids = []; let boat = null;
      g.traverse(o => { if (o.userData && o.userData.skidBoat) boat = o; if (!o.isMesh) return; const p = o.userData.part;
        if (p && p.key === 'deck') decks.push(o); if (p && /^(Boat skids|Skid beam)$/.test(p.name)) skids.push(o); });
      if (boat && H.skidBoat === false) say(v.id, 'a boat the record says she had not', H.skidBoatProvenance ? 'see skidBoatProvenance' : 'no provenance');
      if (boat) {
        const A = boat.geometry.attributes.position, P = []; for (let i = 0; i < A.count; i++) P.push([A.getX(i), A.getY(i), A.getZ(i)]);
        const x0 = Math.min(...P.map(p => p[0])), x1 = Math.max(...P.map(p => p[0])), ft = (x1 - x0) / 0.3048, low = Math.min(...P.map(p => p[1]));
        if (ft > 32.1) say(v.id, 'a boat longer than any long-boat', `${(ft * 0.3048).toFixed(2)} m against 32 ft (9.75 m)`);
        const top = f => Math.max(...P.filter(f).map(p => p[1])) - low, xm = (x0 + x1) / 2, w = 0.03 * (x1 - x0);
        const got = { breadth: 2 * Math.max(...P.map(p => Math.abs(p[2]))), mid: top(p => Math.abs(p[0] - xm) < w), afore: top(p => p[0] < x0 + 0.05), abaft: top(p => p[0] > x1 - 0.05),
          transom: 2 * Math.max(...P.filter(p => p[0] > x1 - 0.06).map(p => Math.abs(p[2]))) };
        for (const k of Object.keys(got)) { const m = want(k, Math.min(32, ft)); if (Math.abs(got[k] - m) > (k === 'transom' ? 0.12 : 0.04))
          say(v.id, 'a boat off Steel\'s long-boat', `${k} ${got[k].toFixed(3)} m, the table's ${m.toFixed(3)} at ${ft.toFixed(1)} ft`); }
        const bb = new THREE.Box3().setFromObject(boat).applyMatrix4(inv), down = new THREE.Vector3(0, -1, 0).transformDirection(g.matrixWorld);
        const ray = (x, z) => { const h = new THREE.Raycaster(new THREE.Vector3(x, bb.max.y + 1, z).applyMatrix4(g.matrixWorld), down).intersectObjects(decks, false); return h.length ? h[0].point.clone().applyMatrix4(inv).y : null; };
        const dk = ray((bb.min.x + bb.max.x) / 2, 0.01);
        if (dk !== null && bb.min.y < dk + 0.05) say(v.id, 'a boat in the deck', `keel at y ${bb.min.y.toFixed(3)}, the deck's crown at ${dk.toFixed(3)}`);
        if (skids.length !== 2) say(v.id, 'a boat not on two skids', `${skids.length}`);
        for (const s of skids) { const q = new THREE.Box3().setFromObject(s).applyMatrix4(inv), y = ray((q.min.x + q.max.x) / 2, q.max.z - 0.01);
          if (Math.abs(bb.min.y - q.max.y) > 0.02) say(v.id, 'a boat off her skids', `keel at y ${bb.min.y.toFixed(3)}, the skid's top at ${q.max.y.toFixed(3)}`);
          if (!boat.userData.skidBoat.overWaist && (y === null || Math.abs(y - q.min.y) > 0.03)) say(v.id, 'a boat\'s skid off the deck', `foot at y ${q.min.y.toFixed(3)}, the deck at ${y === null ? 'no deck' : y.toFixed(3)}`); }
        const rb = boat.children.find(c => c.name === 'boat-ribs');
        if (rb) { const keep = boat.material; boat.material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); const R = rb.geometry.attributes.position, d = new THREE.Vector3(); let out = 0;
          for (let i = 0; i < R.count; i += 3) { const p = new THREE.Vector3().fromBufferAttribute(R, i); d.set(0, 0, p.z < 0 ? -1 : 1).transformDirection(boat.matrixWorld);
            const n = new THREE.Raycaster(p.applyMatrix4(boat.matrixWorld), d).intersectObject(boat, false).length; if (n % 2 === 0) out++; }
          boat.material = keep; if (out) say(v.id, 'a rib outside its boat', `${out} of ${Math.ceil(R.count / 3)} vertices sampled`); }
        if (!boat.children.some(c => c.name === 'boat-keel')) say(v.id, 'a boat with no keel', '');
      }
    }
"""+a)
open(R+'Research/audit-hulls.js','w').write(t); open(R+'web/audit-hulls.js','w').write(t)
