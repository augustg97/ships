() => { const R = {}; for (const d of [3, 4]) { window.__C = null; SHIPS_BT.btGoDay(d); R[d] = window.__C; } return R; }
