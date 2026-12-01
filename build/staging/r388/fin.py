import subprocess
B='/Users/augustgweon/Ships/'; R=B+'build/staging/r388/'
n=len([l for l in open(R+'score1.out') if l.rstrip().endswith((' ok','CHANGED','BLANK'))]); order=open(R+'order.txt').read().split()
have={l.split()[0] for l in open(R+'score1.out') if l.startswith('  ')}
left=[f for f in order if f not in have]
p=B+'HANDOFF.md'; s=open(p).read()
old="- **Proofs** are running as this is written; see the receipt."
assert s.count(old)==1
s=s.replace(old,"""- **Proof B** (the new `hull.js` with the table's half-breadths switched off, `proofB.out`): 54 problems, 52 of them half-breadths. **Proof C** (the new `hull.js`, HEAD's record, `proofC.out`): 6 problems, the silence clause and five classes of shroud through the side.
- **Proof D** (the new `hull.js` and six injections, `proofD.out`): 10 problems, and five of the six are named: the main half-breadth at timber O, the third diagonal at 28, the stern left open, the side plumb over the sheer, a gun among the deadeyes. The sixth, the top-timber half-breadth at timber 16 (0.108 m), is not: the top-timber line stands over the model's sheer there, so clause (a) skips it, and clause (c) reports only its worst place. From timber 12 aft the top-timber line is proved only through the raised decks' sides.""")
t=f"""
**CORRECTION FOR r389.** The wing transom is not a class figure: Steel tabulates it (djvu 29578–29590, "Transoms.—Wing Transom": the height of its upper side over the rabbet, its breadth at the aft side, its round aft and round down). The OCR of the 74's height is spoiled (it reads 26 6 or 27 6); read the scan. The model has it at 27 ft 2½ in.

**RATCHET RECEIPT (r388).** Predicted movers: the six `shipwright*` frames of the 74 and her berth neighbours. Live stamp 1796096204 was read at 19:41.
**RECEIPT (20:19).** {n} of 66 frames captured from 19:36, one process each, beside the three proofs, at a load of 7–14; none failed. **Seven frames moved, all predicted, all looked at (`wit/mv1.png` to `mv3.png`), all accepted with reasons in FRAME-LOG.md:** shipwright-decks 17.520%, shipwright-furled 8.981%, shipwright-astern 8.174%, shipwright-hounds 4.813%, shipwright 4.405%, shipwright-ahead 0.669%, ship-steamer 0.199% (only the 74 at its left edge). The other {n-7} are inside the gate (`score0.out`, `score1.out`, r277's offline scorer; `score1.out` was written after the accepts, so the accepted ones read 0)."""
t+=("\n**r388: 66 of 66 frames scored, 7 accepted, nothing carried.**\n" if not left else f"\n**NOT SCORED: {', '.join(left)}.** The round's clock ran out. No hull but the 74 changed (`s0.txt`, `s1.txt`), so only a 74 in one of these frames could move it. r389 should score them first on its clean HEAD.\n**r388: {n} of 66 frames scored, 7 accepted, {len(left)} carried.**\n")
open(p,'w').write(s.rstrip('\n')+'\n'+t); print(n,left)
