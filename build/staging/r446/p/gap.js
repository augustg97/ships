async () => { const X = SHIPS_BT, B = X.BT, R = [];
  // clear water between two placed hulls, rectangles loa x room on their headings (separating axes)
  const clr = (a, b) => { const dx = b.tx - a.tx, dz = b.tz - a.tz; let m = -1e9;
    for (const h of [a.lh, a.lh + Math.PI / 2, b.lh, b.lh + Math.PI / 2]) { const ux = -Math.sin(h), uz = Math.cos(h);
      const r = (s, q) => Math.abs(ux * -Math.sin(q) + uz * Math.cos(q)) * s.loa / 2 + Math.abs(ux * Math.cos(q) + uz * Math.sin(q)) * s.room / 2;
      m = Math.max(m, Math.abs(dx * ux + dz * uz) - r(a, a.lh) - r(b, b.lh)); } return m; };
  const n = B.spec.campaign.length;
  for (let d = 0; d < n; d++) { X.btGoDay(d); const S = B.ships;
    for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) { const a = S[i], b = S[j]; if (a.side !== b.side) continue;
      const c = clr(a, b); if (c > 12) continue;
      const st = Math.hypot(a.st[0] - b.st[0], a.st[1] - b.st[1]);
      R.push({ d, i, j, side: a.side, anc: X.btAnchored(a), cen: +Math.hypot(a.tx - b.tx, a.tz - b.tz).toFixed(1), clear: +c.toFixed(1),
        stDist: +st.toFixed(1), moved: [!!a.shore, !!a.sep, !!b.shore, !!b.sep], loa: [a.loa, b.loa], room: [+a.room.toFixed(1), +b.room.toFixed(1)], fl: [a.fl, b.fl], scat: !!(B.curDay && B.curDay.scat) }); } }
  return R; }
