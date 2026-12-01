import os
R=os.path.expanduser('~/Ships/'); s=open(R+'build/staging/r386/audit.head.js').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:100]); s=s.replace(a,b)
rep("""        else if (p.key === 'fifeRail' && p.name === 'Fife rail pins') fifePinsM.push(o);
        else if (p.key === 'jeers') jeersM.push(o);""","""        else if (p.key === 'fifeRail' && p.name === 'Fife rail pins') fifePinsM.push(o);
        else if (p.key === 'mastBitts' && p.name === 'Bitt pins') bittPinsM.push(o);   // r386
        else if (p.key === 'jeers') jeersM.push(o);""")
rep("""const pinsM = [], fifeM = [], fifePinsM = [], jeersM = [], deckM = [];""","""const pinsM = [], fifeM = [], fifePinsM = [], jeersM = [], deckM = [], bittPinsM = [];""")
rep("""        const fifePins = [];
""","""        const fifePins = [].concat(...bittPinsM.map(o => o.userData.pins || []));   // r386: the bitts' pins; A-BITTS reads the bitts
        const bitted = i => !!(H.mastBitts && H.mastBitts.masts && H.mastBitts.masts[i]);
""")
rep("""        for (const { m, i } of sq) {
          /* r343: the foot ring""","""        for (const { m, i } of sq) {
          if (bitted(i)) { if (fifeM.some(o => o.userData.fifeRail && o.userData.fifeRail.mast === i)) say(v.id, 'a fife rail and bitts on one mast', `mast ${i}`); continue; }   // r386
          /* r343: the foot ring""")
rep("""          const e = deckAtX(lo.x);
          if (e < 1e8 && lo.y < e + 0.5) say(v.id, 'jeers ending on the deck'""","""          const under = bl.map(b => b.yDeck).filter(y => y !== undefined), e = under.length ? Math.min(...under) : deckAtX(lo.x);   // r386: belayed on the deck below
          if (e < 1e8 && lo.y < e + 0.5) say(v.id, 'jeers ending on the deck'""")
rep("""(p.key === 'fifeRail' && p.name === 'Fife rail pins')) pinsM.push(o);""","""(p.key === 'fifeRail' && p.name === 'Fife rail pins') || (p.key === 'mastBitts' && p.name === 'Bitt pins')) pinsM.push(o);""")
rep("""Math.abs(q.x - b.pin[0]) < 0.16 && Math.abs(q.z - b.pin[2]) < 0.12);""","""Math.abs(q.x - b.pin[0] - (b.coil ? b.coil.dx : 0)) < 0.16 && Math.abs(q.z - b.pin[2]) < 0.12);   // r386: on a cross-piece's face""")
rep("""            const e = deckAtX(b.pin[0]);
            if (e < 1e8 && bot < e + 0.10)""","""            const e = b.yDeck !== undefined ? b.yDeck : deckAtX(b.pin[0]);
            if (e < 1e8 && bot < e + 0.10)""")
rep("""    /* ── A-DECK-WORKS (round 385)""","""    /* ── A-BITTS (round 386): A MAST WITH RECORDED BITTS HAS STEEL'S, ONE PAIR BEFORE IT AND ONE ABAFT, AND ITS JEERS AND CLEW GARNETS
       ARE MADE FAST THERE. The rule keeps its own copy of the 74's figures (Folios XLVII and XXXIV). It reads the boxes of the BUILT
       timber: four posts of the square, two a pair and level athwart, one pair wholly before the mast and one abaft; a cross-piece on
       each, on the side away from the mast, its depth, breadth, ends and height over the DECK MESH under the posts (by ray, so a deck
       that moves convicts it); the heads' height, or their tops under the quarterdeck where they stand on the deck below. No gun, hatch,
       boat, capstan, mast or other fixed part stands in them. Every bitt pin is in a cross-piece. The course's clew garnets and the jeers
       of a bitted mast are on its pins. A fall led through a deck passes inside a scuttle's opening at the deck. And a timber
       two-decker whose record has islands and no mastBitts is convicted. */
    if (!(H.build === 'iron' || H.build === 'steel') && H.islands && !H.mastBitts) say(v.id, 'a ship with raised decks and no bitts recorded', 'hull.islands and no hull.mastBitts');
    if (H.mastBitts) {
      g.updateMatrixWorld(true);
      const ftB = (f, i) => (f + i / 12) * 0.3048, STEEL = { 0: { sq: ftB(1, 0), head: ftB(3, 10), cb: ftB(0, 9), cd: ftB(0, 7) }, 1: { sq: ftB(1, 1), cb: ftB(0, 10), cd: ftB(0, 8.5), top: ftB(1, 10), ends: ftB(2, 0) } };
      const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), pB = o => { for (let q = o; q; q = q.parent) if (q.userData && q.userData.part) return q.userData.part; return null; };
      /* pushBoxTo draws a timber as twelve triangles: 36 indices */
      const boxes = o => { const A = o.geometry.attributes.position, I = o.geometry.index, out = [], V = new THREE.Vector3(), M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
        for (let k = 0; k < I.count; k += 36) { const b = new THREE.Box3(); for (let j = k; j < k + 36; j++) b.expandByPoint(V.fromBufferAttribute(A, I.getX(j)).applyMatrix4(M)); out.push(b); } return out; };
      const decks = [], solid = [], RPb = /stay|shroud|sheet|brace$|braces|halyard|lift|tack|bowline|clew|bunt|fall|rope|coil|ratline|lanyard|jeer|tye|rigging|line|vang|pendant|tackle|guy|sail/i;
      const timber = [], pinM = [], scut = [], gear = [], mastM = [];
      g.traverse(o => { if (!o.isMesh) return; const p = pB(o); if (!p) return;
        if (p.key === 'mastBitts') { (p.name === 'Bitt pins' ? pinM : timber).push(o); return; }
        if (p.key === 'mastScuttle') { if (o.name === 'hatch-void') scut.push(new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld))); return; }
        if (p.key === 'deck' && !/Waterplane|Gunwale|log/i.test(p.name || '') || (p.key === 'forecast' && o.userData.islandDeck)) { decks.push(o); return; }
        if (p.key === 'mast') mastM.push(o);
        for (const b of (o.userData.belays || [])) gear.push(b);
        if (!/^(deck|frames|planking|forecast|waterway|bulwarkStanchion|yard|boom|gaff)$/.test(p.key) && !RPb.test(p.key)) solid.push([o, p]); });
      const down = new THREE.Vector3(0, -1, 0).transformDirection(g.matrixWorld);
      const deckUnder = (x, y, z) => { const rc = new THREE.Raycaster(new THREE.Vector3(x, y, z).applyMatrix4(g.matrixWorld), down); const sc = new THREE.Vector3().setFromMatrixScale(g.matrixWorld).y;
        const old = decks.map(o => o.material.side); decks.forEach(o => { o.material.side = THREE.DoubleSide; }); const h = rc.intersectObjects(decks, false)[0]; decks.forEach((o, k) => { o.material.side = old[k]; }); return h ? y - h.distance / sc : null; };
      for (const key of Object.keys(H.mastBitts.masts)) {
        const i = +key, F = STEEL[i], at = `mast ${i}`, T = timber.filter(o => o.userData.mastBitts && o.userData.mastBitts.mast === i);
        if (!F) { say(v.id, 'bitts with no figures to read them against', at); continue; }
        if (T.length !== 1) { say(v.id, 'recorded bitts not built', `${at}: ${T.length} meshes`); continue; }
        const B = boxes(T[0]), dx = b => b.max.x - b.min.x, dy = b => b.max.y - b.min.y, dz = b => b.max.z - b.min.z;
        const posts = B.filter(b => dy(b) > 0.6), cross = B.filter(b => dy(b) <= 0.6), near = (a, b, t, what) => { if (Math.abs(a - b) > t) say(v.id, 'bitts off their figure', `${at}: ${what} ${a.toFixed(3)} m against ${b.toFixed(3)}`); };
        if (posts.length !== 4 || cross.length !== 2) { say(v.id, 'bitts short of a timber', `${at}: ${posts.length} posts and ${cross.length} cross-pieces, 4 and 2 wanted`); continue; }
        /* the mast, from its own ring's middle at the height of the cross-pieces: the lowest mast mesh near them */
        const mid = (cross[0].max.x + cross[1].min.x) / 2; let mx0 = 1e9, mx1 = -1e9;
        for (const o of mastM) { const b = new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); if (b.min.y < cross[0].max.y + 0.5 && b.max.y > cross[0].max.y + 8 && Math.abs(b.min.x + 0.4 - mid) < 2.5) {
          const A = o.geometry.attributes.position, V = new THREE.Vector3(), M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); let lo = 1e9; for (let k = 0; k < A.count; k++) lo = Math.min(lo, V.fromBufferAttribute(A, k).applyMatrix4(M).y);
          for (let k = 0; k < A.count; k++) { V.fromBufferAttribute(A, k).applyMatrix4(M); if (V.y < lo + 0.4) { mx0 = Math.min(mx0, V.x); mx1 = Math.max(mx1, V.x); } } } }
        if (mx1 < mx0) { say(v.id, 'bitts round no mast', at); continue; }
        for (const sg of [-1, 1]) {
          const P = posts.filter(b => sg < 0 ? b.max.x < mx0 : b.min.x > mx1 - 0.35), where = sg < 0 ? 'fore' : 'after';
          if (P.length !== 2 || Math.abs(P[0].min.x - P[1].min.x) > 0.01 || Math.abs(P[0].min.z + P[1].max.z) > 0.01) { say(v.id, 'a pair of bitts out of place', `${at}: ${P.length} posts stand ${where} of the mast (its foot spans x ${mx0.toFixed(2)} to ${mx1.toFixed(2)}), or the two are not level and equal`); continue; }
          const X = cross.filter(b => sg < 0 ? b.min.x < P[0].min.x : b.max.x > P[0].max.x)[0];
          if (!X || (sg < 0 ? X.max.x > P[0].max.x - 0.05 : X.min.x < P[0].min.x + 0.05)) { say(v.id, 'a cross-piece on the wrong side', `${at}, the ${where} pair`); continue; }
          for (const b of P) { near(dx(b), F.sq, 0.003, 'post fore and aft'); near(dz(b), F.sq, 0.003, 'post athwart'); }
          near(dx(X), F.cb, 0.003, 'cross-piece broad'); near(dy(X), F.cd, 0.003, 'cross-piece deep');
          const zc = P.map(b => (b.min.z + b.max.z) / 2), d = deckUnder((P[0].min.x + P[0].max.x) / 2, X.max.y, zc[0]);
          if (d === null) { say(v.id, 'bitts with no deck under them', `${at}, the ${where} pair`); continue; }
          if (Math.min(...P.map(b => b.min.y)) > d + 0.001) say(v.id, 'bitts off the deck', `${at}, the ${where} pair: the feet ${(Math.min(...P.map(b => b.min.y)) - d).toFixed(3)} m over it`);
          near(X.max.y - d, F.top || H.mastBitts.masts[key].crossTopM, 0.05, 'cross-piece over the deck');
          if (F.ends) near(X.max.z - Math.max(P[0].max.z, P[1].max.z), F.ends, 0.005, 'cross-piece ends without the bitts');
          if (F.head) near(P[0].max.y - d, F.head, 0.05, 'heads over the deck');
          else { const up = deckUnder((P[0].min.x + P[0].max.x) / 2, P[0].max.y + 3, zc[0]); if (up === null || P[0].max.y > up || P[0].max.y < up - 0.4) say(v.id, 'bitts not let into the deck over them', `${at}, the ${where} pair: heads at ${P[0].max.y.toFixed(2)}, the deck over them at ${up === null ? 'none' : up.toFixed(2)}`); }
        }
        for (const [o, p] of solid) { const bb = new THREE.Box3().setFromObject(o); const A = o.geometry.attributes.position, I = o.geometry.index, N = I ? I.count : A.count, tri = new THREE.Triangle(), V3 = [0, 1, 2].map(() => new THREE.Vector3()); let hit = 0;
          for (const b0 of B) { const c = b0.clone().expandByScalar(-0.004), w = c.clone().applyMatrix4(g.matrixWorld); if (!bb.intersectsBox(w)) continue;
            for (let k = 0; k < N && !hit; k += 3) { for (let j = 0; j < 3; j++) V3[j].fromBufferAttribute(A, I ? I.getX(k + j) : k + j).applyMatrix4(o.matrixWorld).applyMatrix4(inv); if (c.intersectsTriangle(tri.set(...V3))) hit = 1; } }
          if (hit) say(v.id, 'something standing in the bitts', `${at}: ${p.key} / ${p.name}`); }
        const pins = [].concat(...pinM.filter(o => o.userData.mastBitts && o.userData.mastBitts.mast === i).map(o => o.userData.pins || []));
        for (const p of pins) if (!cross.some(b => p[0] > b.min.x && p[0] < b.max.x && p[2] > b.min.z && p[2] < b.max.z && p[1] > b.min.y && p[1] < b.max.y)) { say(v.id, 'a bitt pin in no cross-piece', `${at}: [${p}]`); break; }
        const want = gear.filter(b => b.mast === i && (b.part === 'jeers' || (b.part === 'clewline' && !(b.tier > 0))));
        if (pins.length && want.length < (i < 2 ? 4 : 0)) say(v.id, 'jeers or clew garnets belayed nowhere', `${at}: ${want.length} of 4`);
        for (const b of want) if (!pins.some(p => Math.hypot(p[0] - b.pin[0], p[1] - b.pin[1], p[2] - b.pin[2]) < 0.05)) say(v.id, 'heavy gear made fast off the bitts', `${at}: the ${b.side} ${b.part} at [${b.pin}]`);
      }
      for (const b of gear) if (b.lead === 'through the deck') {
        if (!b.thru || !scut.some(q => b.thru[0] > q.min.x && b.thru[0] < q.max.x && b.thru[2] > q.min.z && b.thru[2] < q.max.z && Math.abs(b.thru[1] - q.max.y) < 0.15)) say(v.id, 'a fall through the planks', `the ${b.side} ${b.part} of mast ${b.mast} at [${b.thru}]`);
      } else if (b.pin && b.from && b.foot === 'bitts' && b.yDeck !== undefined) say(v.id, 'a fall through the planks', `the ${b.side} ${b.part} of mast ${b.mast} records no scuttle`);
    }
    /* ── A-DECK-WORKS (round 385)""")
open(R+'Research/audit-hulls.js','w').write(s)
s=open(R+'Research/audit-hulls.js').read()
rep("""          const pa = o.geometry.attributes.position;
          for (let i = 0; i < pa.count; i++) { P5.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld);
            const u = uAtX2(P5.x);""","""          const pa = o.geometry.attributes.position;
          /* r386: a fall belayed on the deck below goes down through a scuttle (A-BITTS reads the scuttle): its leg from there to its pin */
          const legs = (o.userData.belays || []).filter(b => b.thru).map(b => new THREE.Line3(new THREE.Vector3(...b.thru), new THREE.Vector3(...b.head))), Q5 = new THREE.Vector3();
          for (let i = 0; i < pa.count; i++) { P5.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld);
            if (legs.some(l => l.closestPointToPoint(P5, true, Q5).distanceTo(P5) < 0.06)) continue;
            const u = uAtX2(P5.x);""")
rep("""if (wantJ && gotJ === wantJ && legsOf('jeers') !== 4 * wantJ)""","""/* r386: a fall led through a deck is drawn in two legs */
      let jThru = 0; g.traverse(o => { const p = o.isMesh && tagOf(o); if (p && p.key === 'jeers') jThru += (o.userData.belays || []).filter(b => b.thru).length; });
      if (wantJ && gotJ === wantJ && legsOf('jeers') - jThru !== 4 * wantJ)""")
open(R+'Research/audit-hulls.js','w').write(s)
