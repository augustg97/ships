async () => { const X = SHIPS_BT, B = X.BT; X.btGoDay(10);
  return B.ships.map((s, i) => ({ i, side: s.side, shore: !!s.shore, sep: !!s.sep, off: +Math.hypot(s.tx - s.st[0], s.tz - s.st[1]).toFixed(1) })).filter(q => q.shore || q.sep); }
