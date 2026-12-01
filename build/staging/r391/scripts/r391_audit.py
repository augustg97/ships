import sys
s=open(sys.argv[1],encoding='utf8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
rep("    const lowerOf = mk => {\n","""    /* r391: a hull with a table of spars (hull.sparTable): the mast's whole length from its row, and the depth from the deck to its step */
    const tabRow = mk => { const i = (H.masts || []).indexOf(mk); return H.sparTable && i >= 0 && H.sparTable.masts ? H.sparTable.masts[i] : null; };
    const HStab = H.sparTable && H.sheerTable ? SHIPS_HULL.hullSurface(H) : null;
    const tabStep = mk => { const r = tabRow(mk), W = H.sheerTable.waterlineOverRabbetFt; return HStab.deck(mk.at) + (W[0] * 12 + W[1]) * 0.0254 - (r.step.cuttingDownIn + r.step.keelsonIn + r.step.stepIn) * 0.0254; };
    const lowerOf = mk => {
      if (tabRow(mk)) return (tabRow(mk).lengthFt[0] * 12 + tabRow(mk).lengthFt[1]) * 0.0254 - tabStep(mk);
""")
# the three Steel rules read the step per mast
a="const rec = H.mastStep && H.mastStep.belowDeckM > 0 ? H.mastStep.belowDeckM : 0;"
assert s.count(a)==3
i=s.index("A-MAST-HEEL (round 347)"); 
h1=s.index(a); s=s[:h1]+"const recH = H.mastStep && H.mastStep.belowDeckM > 0 ? H.mastStep.belowDeckM : 0;"+s[h1+len(a):]
rep("        const whole = (mk.height || 0) * (H.lwl + H.beam) / 2, span","        const row = tabRow(mk), rec = row ? tabStep(mk) : recH;\n        const whole = row ? (row.lengthFt[0] * 12 + row.lengthFt[1]) * 0.0254 : (mk.height || 0) * (H.lwl + H.beam) / 2, span")
h2=s.index(a); s=s[:h2]+"const recH = H.mastStep && H.mastStep.belowDeckM > 0 ? H.mastStep.belowDeckM : 0;"+s[h2+len(a):]
rep("        const stepped = rec > 0 && steelLen(mk);","        const rec = tabRow(mk) ? tabStep(mk) : recH, stepped = rec > 0 && steelLen(mk);")
h3=s.index(a); s=s[:h3]+"const recH = H.mastStep && H.mastStep.belowDeckM > 0 ? H.mastStep.belowDeckM : 0;"+s[h3+len(a):]
rep("        const steel = rec > 0 && steelLen(mk);","        const rec = tabRow(mk) ? tabStep(mk) : recH, steel = rec > 0 && steelLen(mk);")
m="    /* ── A-LATEEN-HEEL-DECK (round 351)"
rep(m,open('rule.js',encoding='utf8').read()+m)
open(sys.argv[2],'w',encoding='utf8').write(s)
s=open(sys.argv[2],encoding='utf8').read()
rep("""        const radAt = (t0, tol) => { let r = 0, n = 0; pts.forEach((q, i) => { if (Math.abs(ts[i] - t0) <= tol) { r += q.clone().sub(c).addScaledVector(d, -ts[i]).length(); n++; } }); return n ? r / n : NaN; };
        return { foot""","""        const radAt = (t0, tol) => { let r = 0, n = 0; pts.forEach((q, i) => { if (Math.abs(ts[i] - t0) <= tol) { r += q.clone().sub(c).addScaledVector(d, -ts[i]).length(); n++; } }); return n ? r / n : NaN; };
        /* r391: a mast with a profile has more than two rings, and its radius at a height is read between the two rings beside it */
        const ring = []; [...ts].sort((p, q) => p - q).forEach(t => { if (!ring.length || t - ring[ring.length - 1] > 0.05) ring.push(t); });
        const ringR = ring.length > 2 && ring.length < 40 ? ring.map(t => radAt(t + 0.005, 0.03)) : null;
        const radT = ringR ? k => { const t = tMin + k * span; for (let i = 1; i < ring.length; i++) if (t <= ring[i]) return ringR[i - 1] + (ringR[i] - ringR[i - 1]) * Math.max(0, (t - ring[i - 1]) / (ring[i] - ring[i - 1])); return ringR[ringR.length - 1]; } : null;
        return { radT, foot""")
rep("          const rAt = m.rFoot + (m.rHead - m.rFoot) * t, expect = rAt + yd.ax.rMid;","          const rAt = m.radT ? m.radT(t) : m.rFoot + (m.rHead - m.rFoot) * t, expect = rAt + yd.ax.rMid;")
rep("        if (mm.diaM !== undefined) return mm.diaM;\n        return H.beam * 0.06 * (mz","        if (mm.diaM !== undefined) return mm.diaM;\n        if (tabRow(mm)) return tabRow(mm).diaIn * 0.0254;   // r391\n        return H.beam * 0.06 * (mz")
open(sys.argv[2],'w',encoding='utf8').write(s)
