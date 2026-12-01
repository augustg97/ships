/* ── THE STANDING RIGGING OF A FULL-RIGGED SHIP (hull.standing, round 387) ─────────────
 * Until this round each mast had one stay, from the truck to the foot of the mast ahead, and one backstay a side, from
 * the truck to the edge of the deck. A fidded mast is stayed piece by piece: the lower mast, the topmast and the
 * topgallant mast each have their own stay forward, and the two upper pieces have backstays to the channel. Steel's
 * Art of Rigging (1806 edition) tables every size and says where each rope is made fast; hull.standing carries both, and
 * this draws them. Circumferences are in inches in the table and metres in the record; a rope's radius is c / 2π.
 *   stays[].from   'lower' | 'topmast' | 'topgallant', the piece it holds
 *   stays[].to     { on: 'bowsprit', f }       hearts and a collar round the spar, f of the way out
 *                  { on: 'stem' }              hearts over the bowsprit, the collar's legs to the knee of the head;
 *                                              the stay passes the mast ahead on side `side` (+1 port)
 *                  { on: 'mast', overDeckM }   hearts and a collar round the mast ahead, on its after side
 *                  { on: 'lead', at, down }    a block or thimble on the after side of the mast ahead at `at` ('cap' over
 *                                              the lower top, 'bibs' under it, 'topmast' under the topmast's crosstrees,
 *                                              or a height over the deck in metres), then down to `down`:
 *                                              'deck' (an eye-bolt), 'top', or a drop in metres to a second collar
 *                  { on: 'bees', f, side }     the bees at the side of the bowsprit's end
 *   backstays[]    { from, pairs, circM, deadeyeM }, each set up with two deadeyes on the channel: a topmast's between
 *                  the after shrouds, a topgallant's at the channel's after end. */
function standingLayout(S, H, mastTops, R) {
  const L = S.lwl, B = S.beam, V = (x, y, z) => new THREE.Vector3(x, y, z || 0);
  const out = { stays: [], backstays: [] };
  const walk = u => { const d = H.topDeck(u); return d === null ? H.deck(u) : d; };
  const steeve = (S.steeve || 22) * Math.PI / 180, len = L * (S.bowsprit || 0), x0 = -L / 2 + H.rake(0.02);
  const isl = H.islandOf(0.02), sd = isl && isl.spritHeel !== 'main' ? H.islandDeck(0.02) : H.deck(0.02);
  const sprit = f => ({ p: V(x0 - Math.cos(steeve) * len * f, sd + Math.sin(steeve) * len * f), r: B * (0.020 - 0.010 * f) });
  /* A lower stay leaves its mast inside the top's hole, between the trestletrees. A topmast's leaves it over the
     crosstrees, so that it passes over the hoisted yard; its backstays leave it under them. */
  const headOf = (m, from, back) => from === 'lower' ? m.topY : from === 'topmast' ? (m.tmHead === null ? null : m.tmHead + (back ? -0.15 : 0.5)) : m.tgHead === null ? null : m.tgHead + (back ? 0 : 0.25);
  /* a topmast's stay starts high enough to pass over the crosstrees' fore end and a topgallant's over its hoisted yard:
     both depend on the stay's own slope, so the head is set once the other end is known */
  const lift = (S1, m, aim) => {
    if (S1.from === 'lower') return;
    const s = Math.max(0, (S1.head.y - aim.y) / Math.abs(S1.head.x - aim.x));
    const h = S1.from === 'topmast' ? m.tmHead + Math.max(0.35, s * B * 0.033 + B * 0.007 + S1.rr + 0.03) : m.tgHead + Math.max(0.2, s * 0.42 - 0.05);
    S1.head.set(m.ax(h), h, 0);
  };
  mastTops.forEach(m => {
    const M = m.mi !== undefined ? R.masts[m.mi] : null; if (!M) return;
    const ahead = mastTops.find(q => q.mi === m.mi - 1);
    (M.stays || []).forEach(st => {
      const hy = headOf(m, st.from); if (hy === null || hy === undefined) return;
      const rr = st.circM / (2 * Math.PI), head = V(m.ax(hy), hy), q = st.to, S1 = { name: st.name, mi: m.mi, from: st.from, rr, to: q, head, pts: null, fit: [], rings: [], lanyards: [], legs: [], heartM: st.heartM || 0 };
      /* two hearts on the line from the anchor to the head; returns where the stay itself ends */
      const hearts = (A, ra, towards) => {
        const d = towards.clone().sub(A).normalize(), rh = st.heartM / 2, gap = 0.45;
        const lo = A.clone().addScaledVector(d, ra + rh + 0.02), hi = lo.clone().addScaledVector(d, 2 * rh + gap);
        S1.fit.push({ kind: 'heart', p: lo, r: rh }, { kind: 'heart', p: hi, r: rh });
        for (const k of [-0.5, 0, 0.5]) S1.lanyards.push([lo.clone().add(V(0, 0, k * rh)), hi.clone().add(V(0, 0, k * rh))]);
        return hi.clone().addScaledVector(d, rh * 0.8);
      };
      if (q.on === 'bowsprit') {
        const a = sprit(q.f);
        S1.rings.push({ p: a.p, r: a.r, axis: V(-Math.cos(steeve), Math.sin(steeve)), rr: st.collarM / (2 * Math.PI) });
        S1.pts = [head, hearts(a.p, a.r, head)];
      } else if (q.on === 'stem') {
        const a = sprit(q.f), tu = H.islandTop(0.01), top = V(a.p.x, Math.max(a.p.y + a.r + 0.05, (tu === null ? H.sheer(0.01) : Math.max(tu, H.sheer(0.01))) + q.overStemM), 0);
        /* the stay touches the mast ahead on one side: where the straight line passes its axis */
        const t0 = (head.x - ahead.ax(head.y)) / (head.x - top.x), yc = head.y + (top.y - head.y) * t0;
        const t = (head.x - ahead.ax(yc)) / (head.x - top.x), y2 = head.y + (top.y - head.y) * t;
        const by = V(ahead.ax(y2), y2, q.side * (ahead.rAt(y2) + rr + 0.02));
        S1.pts = [head, by, hearts(top, 0.05, by)];
        S1.passes = { mi: ahead.mi, side: q.side, y: y2 };
        for (const s of [-1, 1]) S1.legs.push({ a: S1.fit[0].p.clone().add(V(0, 0, s * st.heartM * 0.45)), b: V(a.p.x - 0.55, a.p.y - 0.62, s * 0.20), rr: st.collarM / (2 * Math.PI) });
        S1.legs.forEach((lg, i) => { const s = i ? 1 : -1; const mid = V(a.p.x - 0.1, a.p.y, s * (a.r + lg.rr + 0.02)); lg.mid = mid; });
      } else if (q.on === 'mast') {
        const dy = walk(ahead.u), h = dy + q.overDeckM, A = V(ahead.ax(h), h), ra = ahead.rAt(h);
        S1.rings.push({ p: A, r: ra, axis: V(0, 1, 0), rr: st.collarM / (2 * Math.PI) });
        S1.pts = [head, hearts(A, ra, head)];
      } else if (q.on === 'bees') {
        const a = sprit(q.f), e = V(a.p.x, a.p.y + (q.side ? 0 : a.r + rr + 0.01), q.side * (a.r + rr + 0.02)); lift(S1, m, e); S1.pts = [head, e];
        S1.fit.push({ kind: 'bee', p: q.side ? V(a.p.x, a.p.y, q.side * (a.r + 0.03)) : e.clone(), r: q.side ? 0.12 : 0.06 });
      } else if (q.on === 'lead') {
        const dk = walk(ahead.u);
        /* at the bibs the stay comes in under the after edge of the top and between its trestletrees */
        let h = q.at === 'cap' ? ahead.topY + 0.55 : q.at === 'bibs' ? ahead.topY - (0.155 + 0.11) * B * 0.20 - 0.30 : q.at === 'topmast' ? ahead.tmHead - 0.35 : dk + q.at;
        const rb = st.blockM / 2;
        lift(S1, m, V(ahead.ax(h), h));
        if (q.at === 'bibs') {
          const R0 = B * 0.20, ex = ahead.ax(ahead.topY) + R0 * 0.70 + 0.05, ey = ahead.topY - R0 * 0.045 - rr - 0.06;
          const px = ahead.ax(h) + ahead.rAt(h) + 0.05 + rb; h = Math.min(h, ey - (head.y - ey) / (head.x - ex) * (ex - px));
        }
        const A = V(ahead.ax(h), h), ra = ahead.rAt(h), z = (q.side || 0) * 0.14;
        S1.rings.push({ p: A, r: ra, axis: V(0, 1, 0), rr: st.collarM / (2 * Math.PI) });
        const P = V(A.x + ra + 0.05 + rb, h, z);
        S1.fit.push({ kind: 'block', p: P, r: rb });
        let end;
        if (q.down === 'deck') { const x = ahead.ax(dk) + ahead.rAt(dk) + (q.boltM || 0.26); /* the station of the DECK at x: the hull rakes, so it is not x / L */
          let ua = 0.001, ub = 0.999; for (let i = 0; i < 40; i++) { const um = (ua + ub) / 2; if ((um - 0.5) * L + H.rake(um) < x) ua = um; else ub = um; } const uE = (ua + ub) / 2;
          end = V(x, (H.topDeck(uE) === null ? H.deck(uE) + deckCamberAt(S, H, uE, z) : H.topDeck(uE)) + 0.01, z); S1.fit.push({ kind: 'bolt', p: end.clone(), r: 0.05 }); }
        else if (q.down === 'top') { const y = ahead.topY + 0.25; end = V(ahead.ax(y) + ahead.rAt(y) + 0.10 + rb, y, z); S1.fit.push({ kind: 'block', p: end.clone(), r: rb * 0.6 }); S1.rings.push({ p: V(ahead.ax(y), y), r: ahead.rAt(y), axis: V(0, 1, 0), rr: rr * 0.8 }); }
        else { const y = h - q.down; end = V(ahead.ax(y) + ahead.rAt(y) + 0.05 + rb, y, z); S1.fit.push({ kind: 'block', p: end.clone(), r: rb * 0.6 }); S1.rings.push({ p: V(ahead.ax(y), y), r: ahead.rAt(y), axis: V(0, 1, 0), rr: rr * 0.8 }); }
        S1.pts = [head, P, end]; S1.down = q.down;
      }
      out.stays.push(S1);
    });
    const mk = S.masts[m.mi], C = channelRecordOf(S, mk), n = mk.shrouds;
    if (C && M.backstays) {
      const xm = (mk.at - 0.5) * L + H.rake(mk.at), FT = shroudFeet(S, H, mk, true), x1 = FT.chan.x1, pitch = FT.pitch;
      M.backstays.forEach(bs => {
        const hy = headOf(m, bs.from, true); if (!hy) return;
        const rr = bs.circM / (2 * Math.PI), rd = bs.deadeyeM / 2;
        for (let k = 0; k < bs.pairs; k++) for (const side of [1, -1]) {
          const fx = bs.from === 'topmast' ? x1 - pitch * (bs.feet ? bs.feet[k] : k + 1) : x1 - rd * 1.25 - k * rd * 2.3;
          const t = channelTopAt(S, H, fx); if (!t) continue;
          const lo = V(t.x, t.y + C.thickInM + rd, side * (t.z + C.breadthM - 0.05));
          const head = V(m.ax(hy), hy, side * (m.rAt(hy) + rr)), d = head.clone().sub(lo).normalize();
          const hi = lo.clone().addScaledVector(d, 2 * rd + 0.32), foot = hi.clone().addScaledVector(d, rd * 0.8);
          const pts = [head];
          /* where the line would pass inside the top, the rope bears on the edge of it */
          const tt = (head.y - m.topY) / (head.y - foot.y), p = head.clone().lerp(foot, tt), R0 = B * 0.20, ax = m.ax(m.topY);
          const inside = p.x - ax <= R0 * 0.70 + rr && p.x - ax >= 0 && Math.abs(p.z) < R0 + rr + 0.02;
          if (inside) pts.push(V(p.x, m.topY, side * (R0 + rr + 0.02)));
          pts.push(foot);
          out.backstays.push({ mi: m.mi, from: bs.from, k, side, rr, rd, head, foot, lo, hi, pts, onRim: inside });
        }
      });
    }
  });
  return out;
}
function buildStandingRig(S, H, group, mats, mastTops, R) {
  const ropeMat = mats.ropeSolid || mats.spar, V = (x, y, z) => new THREE.Vector3(x, y, z || 0);
  const Q = standingLayout(S, H, mastTops, R);
  const pl = a => a.map(p => [+p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3)]);
  const chain = pts => pts.slice(1).map((p, i) => [pts[i], p]);
  const WHERE = { bowsprit: 'set up with two hearts to a collar round the bowsprit', stem: 'led past the fore mast and set up with two hearts over the bowsprit, to a collar through the knee of the head',
    mast: 'set up with two hearts to a collar round the mast ahead', bees: 'led to the bees at the end of the bowsprit', lead: 'led through a block on the mast ahead and made fast below it' };
  for (const st of Q.stays) {
    const m = ropeMesh(chain(st.pts), st.rr, ropeMat); if (!m) continue;
    m.userData.standingStay = { mi: st.mi, name: st.name, from: st.from, on: st.to.on, pts: pl(st.pts), circM: +(st.rr * 2 * Math.PI).toFixed(4), down: st.down === undefined ? null : st.down, passes: st.passes || null };
    group.add(tag(m, 'stay', st.name, `The ${st.name[0].toLowerCase() + st.name.slice(1)}, ${Math.round(st.rr * 2 * Math.PI / 0.0254 * 2) / 2} inches round, holds its mast against falling aft. It is ${WHERE[st.to.on]}.`));
    const f = new THREE.Group();
    for (const r of st.rings) {
      const g = new THREE.Mesh(new THREE.TorusGeometry(r.r + r.rr, r.rr, 8, 24), ropeMat);
      g.quaternion.setFromUnitVectors(V(0, 0, 1), r.axis.clone().normalize()); g.position.copy(r.p); f.add(g);
    }
    for (const k of st.fit) {
      const th = k.kind === 'heart' ? k.r * 0.55 : k.kind === 'bolt' ? 0.04 : k.r * 0.8;
      const d = new THREE.Mesh(new THREE.CylinderGeometry(k.r, k.r, th, 18), k.kind === 'bolt' ? mats.iron : mats.woodDark);
      d.rotation.x = Math.PI / 2; d.position.copy(k.p); if (k.kind === 'bolt') d.position.y += k.r * 0.6;
      d.userData.stayFit = { kind: k.kind, name: st.name }; f.add(d);
    }
    const ly = ropeMesh(st.lanyards, Math.max(0.012, st.rr * 0.33), ropeMat); if (ly) f.add(ly);
    for (const lg of st.legs) { const lm = ropeMesh(chain([lg.a, lg.mid, lg.b]), lg.rr, ropeMat); if (lm) f.add(lm); }
    if (f.children.length) group.add(tag(f, 'stayFit', `Setting up of the ${st.name[0].toLowerCase() + st.name.slice(1)}`));
  }
  const by = {};
  for (const b of Q.backstays) (by[b.mi + b.from] = by[b.mi + b.from] || []).push(b);
  for (const list of Object.values(by)) {
    const b0 = list[0], nm = ['Fore', 'Main', 'Mizen'][b0.mi] + (b0.from === 'topmast' ? ' topmast backstays' : ' topgallant backstays');
    const m = ropeMesh([].concat(...list.map(b => chain(b.pts))), b0.rr, ropeMat); if (!m) continue;
    m.userData.standingBackstays = { mi: b0.mi, from: b0.from, circM: +(b0.rr * 2 * Math.PI).toFixed(4), list: list.map(b => ({ side: b.side, k: b.k, pts: pl(b.pts), lo: pl([b.lo])[0], rd: b.rd, onRim: b.onRim })) };
    group.add(tag(m, 'stay', nm, `${list.length / 2} a side. They run from the head of the ${b0.from === 'topmast' ? 'topmast' : 'topgallant mast'} down to the channel, abaft the mast, and hold it against the pull of the sails when the wind is aft.`));
    const f = new THREE.Group(), geo = new THREE.CylinderGeometry(b0.rd, b0.rd, b0.rd * 0.55, 14), ly = [];
    for (const b of list) for (const p of [b.lo, b.hi]) { const d = new THREE.Mesh(geo, mats.woodDark); d.rotation.x = Math.PI / 2; d.position.copy(p); d.userData.stayFit = { kind: 'deadeye', name: nm }; f.add(d); }
    for (const b of list) for (const k of [-0.4, 0, 0.4]) ly.push([b.lo.clone().add(V(k * b.rd)), b.hi.clone().add(V(k * b.rd))]);
    const lm = ropeMesh(ly, 0.010, ropeMat); if (lm) f.add(lm);
    group.add(tag(f, 'stayFit', `Deadeyes of the ${nm[0].toLowerCase() + nm.slice(1)}`));
  }
}

