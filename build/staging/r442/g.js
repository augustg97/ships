async () => { const X = SHIPS_BT, B = X.BT, G = B.shoreGrid, W = B.shoreW, H = B.shoreH, Sb = B.shoreB;
  const cx = (Sb.lon1-Sb.lon0)/W*111195*Math.cos((Sb.lat0+Sb.lat1)/2*Math.PI/180), cz = (Sb.lat1-Sb.lat0)/H*111195;
  let g = 0; const hist = {};
  for (let y = 0; y < H-1; y++) for (let x = 0; x < W-1; x++) { const e = G[y*W+x];
    const s = Math.max(Math.abs(G[y*W+x+1]-e)/cx, Math.abs(G[(y+1)*W+x]-e)/cz);
    if (Math.max(e, G[y*W+x+1], G[(y+1)*W+x]) > -40) { g = Math.max(g, s); const k = Math.min(10, Math.floor(s*4)); hist[k] = (hist[k]||0)+1; } }
  const n = B.spec.campaign.length; let need = 0, all = 0;
  for (let d = 0; d < n; d++) { X.btGoDay(d); B.ships.forEach(s => { const h = s.lh ?? s.hd; all++;
    const c = X.btHullTop(s, s.tx, s.tz, h, 4); if (c > -.5 - g * s.loa / 8) need++; }); }
  return { W, H, cx, cz, gmax: g, hist, need, all };
}
