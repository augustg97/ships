p='/Users/augustgweon/Ships/build/staging/r382/scripts/r382_edit.py'; t=open(p).read()
def s(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a); t=t.replace(a,b)
s("""          const zF = Math.abs(q[2]), rise = k => deckCamberAt(S, H, u, zF - k);
          const car = gunCarriage(q[0], H.deck(u), yA,""","""          const zF = Math.abs(q[2]);
          /* the deck is read at its own station: the stem and the stern rake, so the deck under a gun is not the deck of
             the station its port stands on */
          let ud = u; for (let i = 0; i < 4; i++) ud += (q[0] - deckEdge(S, H, ud)[0]) / S.lwl;
          const yD = H.deck(ud), rise = (k, dx = 0) => H.deck(ud + dx / S.lwl) - yD + deckCamberAt(S, H, ud + dx / S.lwl, zF - k);
          const car = gunCarriage(q[0], yD, yA,""")
s("""{ const uu = u + dx / S.lwl;
            const w = surfacePoint(S, H, uu, 0.62 + 0.38 * Math.min(1, y / H.sheer(uu))); return""","""{ let uu = u + dx / S.lwl, w;
            for (let i = 0; i < 4; i++) { w = surfacePoint(S, H, uu, 0.62 + 0.38 * Math.min(1, y / H.sheer(uu))); uu += (q[0] + dx - w[0]) / S.lwl; } return""")
s("const deck = (dx, s, r) => at(dx, rise(s) + r, s);","const deck = (dx, s, r) => at(dx, rise(s, dx) + r, s);")
s("const P = pts((g0 + g1) / 2);","let P = pts((g0 + g1) / 2);\n      for (const p of P) { const s = K.zFace - K.sgn * p.z; p.y = Math.max(p.y, K.yDeck + rise(s, p.x - K.x) + rb); }\n      /* where the side runs in toward the bow the rope is shorter than its shortest bight: it hangs, between the bight and the straight */\n      if (run(P) > taut * 1.01) { const P0 = P; let h0 = 0, h1 = 1; for (let i = 0; i < 20; i++) { const h = (h0 + h1) / 2; P = P0.map((p, j) => p.clone().lerp(A.clone().lerp(C, j / (P0.length - 1)), h)); if (run(P) > taut) h0 = h; else h1 = h; } }")
s("      for (const p of P) { const s = K.zFace - K.sgn * p.z; p.y = Math.max(p.y, K.yDeck + rise(s) + rb); }\n","")
s("run in until the muzzle is at the side\n","run in until the muzzle is at the side\n")
open(p,'w').write(t)
