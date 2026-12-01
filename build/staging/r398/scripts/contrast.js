/* every text on the page against the ground it stands on, WCAG 2 contrast; grounds composited up the ancestors, canvas = not measured */
(() => {
  const P = s => { const m = s.match(/[\d.]+/g); if (!m) return [0,0,0,0]; const a = m.map(Number); if (s.startsWith('color(')) return [a[0]*255,a[1]*255,a[2]*255,a[3]===undefined?1:a[3]]; return [a[0],a[1],a[2],a.length>3?a[3]:1]; };
  const over = (a,b) => { const k=a[3]+b[3]*(1-a[3]); return k?[0,1,2].map(i=>(a[i]*a[3]+b[i]*b[3]*(1-a[3]))/k).concat(k):[0,0,0,0]; };
  const L = c => { const f=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)}); return .2126*f[0]+.7152*f[1]+.0722*f[2]; };
  const out = {};
  for (const e of document.querySelectorAll('body *')) {
    if (/^(SCRIPT|STYLE|CANVAS|OPTION)$/.test(e.tagName)) continue;
    if (![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())) continue;
    let g=[0,0,0,0], x=e, op=1;
    while (x && g[3]<.995) { const s=getComputedStyle(x); op*= x===e?+s.opacity:1; let b=P(s.backgroundColor);
      if (s.backgroundImage.includes('gradient')) { const cs=s.backgroundImage.match(/rgba?\([^)]+\)/g)||[]; const ops=cs.map(P).sort((p,q)=>q[3]-p[3])[0]; if (ops) b=over(b,ops); }
      g=over(g,b); if (x.tagName==='BODY'||s.position==='fixed'&&g[3]<.3) break; x=x.parentElement; }
    if (g[3]<.5) continue;                                   // on the canvas
    g=over(g,[239,234,222,1]);
    const c0=P(getComputedStyle(e).color); c0[3]*=op; const c=over(c0,g), a=L(c), b=L(g), r=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    const sel=(e.parentElement&&e.parentElement.className?'.'+String(e.parentElement.className).split(' ').join('.')+'>':'')+e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className?'.'+e.className.split(' ').join('.'):'');
    const px=parseFloat(getComputedStyle(e).fontSize);
    if (!out[sel]||out[sel][0]>r) out[sel]=[+r.toFixed(2),px,g.slice(0,3).map(Math.round).join(),c.slice(0,3).map(Math.round).join(),e.textContent.trim().slice(0,28)];
  }
  return out;
})()
