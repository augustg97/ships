R='/Users/augustgweon/Ships/'
p=R+'Research/audit-hulls.js'; t=open(p).read()
def s(a,b,n=1):
    global t
    assert t.count(a)==n,(t.count(a),a[:90]); t=t.replace(a,b)
# anchor rules: the port's own v
s("SHIPS_HULL.surfacePoint(H, HSs, pp.uLo, rowsS[rowsS.length - 1].port)[0], SHIPS_HULL.surfacePoint(H, HSs, pp.uHi, rowsS[rowsS.length - 1].port)[0]",
  "SHIPS_HULL.surfacePoint(H, HSs, pp.uLo, pp.v)[0], SHIPS_HULL.surfacePoint(H, HSs, pp.uHi, pp.v)[0]")
s("SHIPS_HULL.surfacePoint(H, HSb, p.uLo, top.port)[0], x1 = SHIPS_HULL.surfacePoint(H, HSb, p.uHi, top.port)[0];",
  "SHIPS_HULL.surfacePoint(H, HSb, p.uLo, p.v)[0], x1 = SHIPS_HULL.surfacePoint(H, HSb, p.uHi, p.v)[0];")
s("SHIPS_HULL.surfacePoint(H, HSb, p.u, top.lo)[1], y1 = SHIPS_HULL.surfacePoint(H, HSb, p.u, top.hi)[1];",
  "SHIPS_HULL.surfacePoint(H, HSb, p.u, p.lo)[1], y1 = SHIPS_HULL.surfacePoint(H, HSb, p.u, p.hi)[1];")
s("const HSb = SHIPS_HULL.hullSurface(H), top = rows[rows.length - 1];","const HSb = SHIPS_HULL.hullSurface(H);")
# gun laid: the shader's own port for this gun
s("if (hm && d !== undefined) { const lo = hm.uniforms.uTierPortLo.value.getComponent(d), hi = hm.uniforms.uTierPortHi.value.getComponent(d);\n",
  "if (hm && d !== undefined) { let lo = hm.uniforms.uTierPortLo.value.getComponent(d), hi = hm.uniforms.uTierPortHi.value.getComponent(d);\n"
  "                /* r381: a recorded port is cut at its own sill and head (uRecPortV), not at the tier's */\n"
  "                if (hm.uniforms.uTierPortRec && hm.uniforms.uTierPortRec.value.getComponent(d) > 0.5 && hm.uniforms.uRecPortV) {\n"
  "                  const k = hm.uniforms.uRecPort.value.findIndex(P => Math.round(P.z) === d && gi.u >= P.x && gi.u <= P.y);\n"
  "                  if (k >= 0) { lo = hm.uniforms.uRecPortV.value[k].x; hi = hm.uniforms.uRecPortV.value[k].y; } }\n")
# stations
s("""          const xs = [];
          for (let i = 0; i < nRec; i++) { const P = U.uRecPort.value[i]; if (Math.round(P.z) !== d) continue;
            xs.push([SHIPS_HULL.surfacePoint(H, HSp, P.x, vP)[0], SHIPS_HULL.surfacePoint(H, HSp, P.y, vP)[0]]); }
""","""          const xs = [], VV = U.uRecPortV ? U.uRecPortV.value : null;
          if (!VV) say(v.id, 'recorded ports cut at the tier\\'s height', `tier ${d}: the hull material has no uRecPortV`);
          let offN = 0, offW = 0, offE = '', inWale = 0, offBand = 0;
          for (let i = 0; i < nRec; i++) { const P = U.uRecPort.value[i]; if (Math.round(P.z) !== d) continue;
            const vc = VV ? (VV[i].x + VV[i].y) / 2 : vP, um = (P.x + P.y) / 2;
            xs.push([SHIPS_HULL.surfacePoint(H, HSp, P.x, vc)[0], SHIPS_HULL.surfacePoint(H, HSp, P.y, vc)[0]]);
            /* (f) r381: the sill and the head off the deck at the port's own station */
            const lo = SHIPS_HULL.surfacePoint(H, HSp, um, VV ? VV[i].x : U.uTierPortLo.value.getComponent(d))[1], hi = SHIPS_HULL.surfacePoint(H, HSp, um, VV ? VV[i].y : U.uTierPortHi.value.getComponent(d))[1];
            const want = HSp.deck(um) - (R.deckBelowM || 0) + R.sillM, e = Math.max(Math.abs(lo - want), Math.abs(hi - lo - R.hM));
            if (e > 0.01) { offN++; if (e > offW) { offW = e; offE = `x ${(xs[xs.length - 1][0]).toFixed(2)}: sill ${lo.toFixed(3)} (Steel's ${want.toFixed(3)}), ${(hi - lo).toFixed(3)} deep (${R.hM})`; } }
            /* (g) r381: and the whole opening in its tier's paint band, clear of the wales */
            const SB = SHIPS_HULL.sideBands(H), vl = VV ? VV[i].x : 0, vh = VV ? VV[i].y : 0;
            if (VV && H.paintBands && (vl < SB.tiers[d].lo - 1e-3 || vh > SB.tiers[d].hi + 1e-3)) offBand++;
            if (VV && SB.wales.some(w => vl < w.v0 + w.thick / 2 - 1e-3 && vh > w.v0 - w.thick / 2 + 1e-3)) inWale++; }
          if (offN) say(v.id, 'a recorded port off Steel\\'s sill or depth', `tier ${d}: ${offN} port(s), worst at ${offE}`);
          if (offBand) say(v.id, 'a recorded port outside its paint band', `tier ${d}: ${offBand} port(s)`);
          if (inWale) say(v.id, 'a wale across a recorded port', `tier ${d}: ${inWale} port(s)`);
""")
s("const lpp = R.foreM + R.nSide * R.wM + (R.nSide - 1) * R.clearM + R.aftM;",
  "const Q = H.tierPorts.find(t => t && t.foreM > 0 && t.aftM > 0 && t.nSide > 0 && !t.aftOpen) || R;   // r381: a tier marked aftOpen does not supply the length\n"
  "            if (R.aftOpen && !R.contested) say(v.id, 'a port row that does not close, unstated', `tier ${d}`);\n"
  "            const lpp = Q.foreM + Q.nSide * Q.wM + (Q.nSide - 1) * Q.clearM + Q.aftM;")
s("const uq = U.uRecPort.value.find(P => Math.round(P.z) === d && Math.abs(SHIPS_HULL.surfacePoint(H, HSp, (P.x + P.y) / 2, vP)[0] - (xs[k][0] + xs[k][1]) / 2) < 0.05);\n              const uu",
  "const qi = U.uRecPort.value.findIndex(P => Math.round(P.z) === d && Math.abs(SHIPS_HULL.surfacePoint(H, HSp, (P.x + P.y) / 2, vP)[0] - (xs[k][0] + xs[k][1]) / 2) < 0.10), uq = qi >= 0 ? U.uRecPort.value[qi] : null;\n              const uu")
s("const sill = SHIPS_HULL.surfacePoint(H, HSp, uu, U.uTierPortLo.value.getComponent(d))[1], head = SHIPS_HULL.surfacePoint(H, HSp, uu, U.uTierPortHi.value.getComponent(d))[1];",
  "const sill = SHIPS_HULL.surfacePoint(H, HSp, uu, uq && VV ? VV[qi].x : U.uTierPortLo.value.getComponent(d))[1], head = SHIPS_HULL.surfacePoint(H, HSp, uu, uq && VV ? VV[qi].y : U.uTierPortHi.value.getComponent(d))[1];")
s("if (hits => 0)","",0)
# (h) two tiers on one pitch
s("""        H.tierPorts.forEach((R, d) => {
          if (!R || !(R.foreM > 0)) return;
""","""        /* (h) r381: where two recorded tiers share a pitch, the lower's ports stand midway between the upper's (Steel's
           Folios XIX and XXXII agree on this to the half inch): read off the drawn ports */
        for (let d = 0; d + 1 < H.tierPorts.length; d++) { const A = H.tierPorts[d], C = H.tierPorts[d + 1];
          if (!A || !C || !(A.foreM > 0) || !(C.foreM > 0) || Math.abs(A.wM + A.clearM - C.wM - C.clearM) > 0.01) continue;
          const cx = q => { const o = []; for (let i = 0; i < nRec; i++) { const P = U.uRecPort.value[i], V = U.uRecPortV && U.uRecPortV.value[i]; if (Math.round(P.z) === q && V) o.push((SHIPS_HULL.surfacePoint(H, HSp, P.x, (V.x + V.y) / 2)[0] + SHIPS_HULL.surfacePoint(H, HSp, P.y, (V.x + V.y) / 2)[0]) / 2); } return o.sort((a, b) => a - b); };
          const lo = cx(d), up = cx(d + 1), off = lo.filter(x => { const k = up.findIndex(y => y > x); return k < 1 || Math.abs((up[k] + up[k - 1]) / 2 - x) > 0.02; });
          if (off.length) say(v.id, 'gun-deck ports not midway between the ports above', `${off.length} of ${lo.length}, first at x ${off[0].toFixed(2)}`); }
        H.tierPorts.forEach((R, d) => {
          if (!R || !(R.foreM > 0)) return;
""")
open(p,'w').write(t); open(R+'web/audit-hulls.js','w').write(t) if False else None
