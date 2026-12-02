p='Research/audit-hulls.js'; s=open(p).read()
anchor="""              /* r417 A-FIRE: a day the record gives fireships"""
assert s.count(anchor)==1
rule = r"""              /* r423 A-STREAMRIDE: where the stream is a field, each hull rides the water she is in. The audit steps btFrame once by
                 half a second and reads every ship's drift over the ground: less her own way through the water (her heading and speed
                 after the step) and plus the fleet's way, what is left must be the field's velocity at her position (btStreamVel), to
                 1 cm/s. A step the shore refused (no motion at all) is not read. At anchor the water going by her (`thru`, her wake)
                 must be the field's component along her keel. Until r423 every hull drifted with the day's one stream, the basin's rate
                 at the anchor, and a sekibune in the neck went with 1.9 knots of ebb under her while 6 knots were drawn. */
              if (b.streamSections && B.spec && B.spec.id === b.id && B.strm && B.ships && B.ships.length) {
                const keep = B.ships.map(s => [s.x, s.z, s.hd, s.spd, s.thru, s.strV]), kf = B.fire && B.fire.ships ? B.fire.ships.map(f => [f.x, f.z]) : [];
                const kt = B.t, ko = B.over.clone(), dt = 0.5, far = [], bad = [];
                let read = 0, held = 0;
                const v0 = B.ships.map(s => SHIPS_BT.btStreamVel(s.x, s.z));
                const uni = [-Math.sin(B.curTo) * B.curMs, Math.cos(B.curTo) * B.curMs];
                const anc = B.ships.map(s => B.anc.indexOf(s.side) >= 0);
                SHIPS_BT.btFrame(performance.now(), dt);
                B.ships.forEach((s, i) => {
                  const k = keep[i], v = v0[i], off = Math.hypot(v[0] - uni[0], v[1] - uni[1]);
                  if (off > 0.05) far.push(i);
                  if (anc[i]) {
                    const w = Math.sin(s.hd) * v[0] - Math.cos(s.hd) * v[1];
                    if (Math.abs(s.thru - w) > 0.01) bad.push(`ship ${i} at anchor: water by her ${s.thru.toFixed(2)} m/s, the field's along her keel ${w.toFixed(2)}`);
                    return;
                  }
                  const gx = (s.x - k[0]) / dt, gz = (s.z - k[1]) / dt;
                  if (gx === 0 && gz === 0) { held++; return; }
                  read++;
                  const rx = gx - (-Math.sin(s.hd) * s.spd - B.wayX), rz = gz - (Math.cos(s.hd) * s.spd - B.wayZ);
                  if (Math.hypot(rx - v[0], rz - v[1]) > 0.01)
                    bad.push(`ship ${i}: drifts ${Math.hypot(rx, rz).toFixed(2)} m/s, the water under her runs ${Math.hypot(v[0], v[1]).toFixed(2)}`);
                });
                B.ships.forEach((s, i) => { [s.x, s.z, s.hd, s.spd, s.thru, s.strV] = keep[i]; });
                if (kf.length) B.fire.ships.forEach((f, i) => { [f.x, f.z] = kf[i]; });
                B.t = kt; B.over.copy(ko);
                const day = b.campaign[B.day];
                if (bad.length) say(bid, 'A-STREAMRIDE a hull off the water she is in', `${day.d}: ${bad.length} of ${B.ships.length} (${far.length} in water the field runs 5 cm/s off the day's stream); ${bad.slice(0, 4).join('; ')}`);
                window.__STREAMRIDE = { day: day.d, ships: B.ships.length, read, held, anchored: anc.filter(a => a).length, far: far.length, bad: bad.length };
              }
"""
s=s.replace(anchor, rule+anchor)
open(p,'w').write(s); print('ok')
