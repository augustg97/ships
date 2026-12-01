import re
P='/Users/augustgweon/Ships/'
s=open(P+'build/staging/r387/hull.head.js',encoding='utf8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:80]); s=s.replace(a,b)

rep("""      mastTops.push({ u, x: truckX, y: truckY });
      /* the staysail block below needs each square mast's own station and truck height */
      stayMasts[mi] = { x, base, T: capY - base };""",
"""      /* r387: the stations a mast's stays and backstays leave it at (buildStandingRig) */
      mastTops.push({ u, x: truckX, y: truckY, mi, ax: mxA, rAt: mastRAt, base,
        eyes: base + lower * LF.shroud, topY: base + lower * LF.top, capY: base + lower,
        tmHead: segs.length >= 2 ? base + lower * LF.heel + top * UH.tm.cross : null,
        tgHead: segHeads.length >= 3 ? base + lower * LF.heel + top * UH.tm.heel + tg * UH.tg.hounds : null });
      /* the staysail block below needs each square mast's own station and truck height */
      stayMasts[mi] = { x, ax: mxA, base, T: capY - base };""")
# class: a staysail's stay ends on the raked mast
rep("""      const hi = [aftM.x, aftM.base + aftM.T * (0.55 + 0.38 * t)];
      const lo = [fwdM.x, fwdM.base + fwdM.T * (0.33 + 0.38 * t)];""",
"""      /* r387: both ends on the mast's axis at their own height. Until this round they stood over the mast's foot, so on
         a raked mast the stay ended in the air: 2.2 m before the 74's mizen and up to 1.0 m abaft her fore mast. */
      const hiY = aftM.base + aftM.T * (0.55 + 0.38 * t), loY = fwdM.base + fwdM.T * (0.33 + 0.38 * t);
      const hi = [aftM.ax(hiY), hiY], lo = [fwdM.ax(loY), loY];""")
rep("""        const head = [fx, hounds + (truck - hounds) * t];
""","""        /* r387: on the mast's axis at its own height, as the staysails' stays are */
        const headY = hounds + (truck - hounds) * t;
        const head = [fx + Math.tan((fm.rake || 0) * Math.PI / 180) * (headY - fbase), headY];
""")
rep("""    /* forestay: forward and down — to the bowsprit for the foremost mast, to the deck at the
       foot of the mast ahead for the others */
""","""    if (standing && m.mi !== undefined && standing.masts[m.mi]) return;   // r387: stayed piece by piece, buildStandingRig
    /* forestay: forward and down — to the bowsprit for the foremost mast, to the deck at the
       foot of the mast ahead for the others */
""")
rep("""  const deckAt = u => H.deck(u);

  mastTops.forEach((m, i) => {
    /* ── A SCHOONER'S""","""  const deckAt = u => H.deck(u);
  const standing = S.standing && S.standing.masts ? S.standing : null;
  if (standing) buildStandingRig(S, H, group, mats, mastTops, standing);

  mastTops.forEach((m, i) => {
    /* ── A SCHOONER'S""")
NEW = open(P+'build/staging/r387/scripts/standing.js',encoding='utf8').read()
rep("""/* ── RIGGING THAT ACTUALLY LEADS SOMEWHERE ─""", NEW+"""
/* ── RIGGING THAT ACTUALLY LEADS SOMEWHERE ─""")
rep("""  brace:    { stage: 6, name: 'Braces',""","""  stayFit:  { stage: 5, name: 'Hearts and deadeyes of the stays',
              what: 'The blocks that set up the stays and backstays. A lower stay ends in a heart, a flat oval block with '
                  + 'one hole, and a lanyard rove between it and a second heart on a collar draws the stay tight. A '
                  + 'topmast stay runs through a block or a thimble on the mast ahead and down to the deck. A backstay '
                  + 'ends in a small deadeye, with another on the channel below it.' },
  brace:    { stage: 6, name: 'Braces',""")
open(P+'build/staging/r387/hull.new.js','w',encoding='utf8').write(s)
