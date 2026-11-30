
## Round 381 — 2026-11-30 — The 74's gun-deck ports are now Steel's, and each has a gun and a lid. Until this round her lower tier was a class pattern: 23 ports a side, evenly spaced, with no gun in the foremost or in the after eight. Steel's Folio XIX tabulates the gun deck's ports. A 74 has 14 a side, 3 ft 5 in fore and aft and 2 ft 9 in deep, 7 ft 6 in apart, with the sill 2 ft 4 in over the gun deck, which puts it 6 ft over the water. Every port is now cut there and has its gun. Over each is an oak lid, hauled up level on two iron hinges by two port ropes, from Folios XXV and XXVI. On both tiers each port's sill and head are laid off from the deck at that port's own station.

**Queue check: August's second list stands worked in full (r57).** The round took r380's item 2 (the lower tier). Item 1 (Steel's sheer rail) was not taken, and this round does the first thing it asked for: the ports no longer ride the paint's line. The round opened at 10:28 with 2.7 GB free and a load of 2. r380 left no unscored frames. `build/staging/r379/run1` and `r380/diff1` were deleted.

**THE SOURCE WAS ALREADY ON DISK.** r363, r364 and r375 recorded that Steel gives no ports for the gun deck. He does, at the foot of Folio XIX (leaf 523, `build/staging/r378/dl/leaf523.jpg`). r364 read the EVEN leaf of that folio (524), which carries the frigates' and merchantmen's columns and no row names. r378 read the odd leaf down to row R and stopped one row short. The 74's column:
- upperside of the lower sills over the deck's plank 2 ft 4 in; lower sills 7½ in deep, upper 6 in; ports 2 ft 9 in deep, 3 ft 5 in fore and aft; foreside of the foremost 18 ft 3 in abaft the foremost perpendicular; aftside of the after one 10 ft 8 in afore the after perpendicular; 7 ft 6 in "from port to port"; 28 in number; 36-pounders.
- **Folio XXV**, leaf 535: "Every gun-deck port to be fitted with a substantial lid made of English oak"; stops not less than 3½ in. **Folio XXVI**, leaf 537: linings 1⅛ in; two iron hinges 4 in broad and 1⅛ in thick; shackle rings 3 in in the clear; a lead pipe of 1⅜ in over each hinge. Text, djvu lines 35079–35080: the hooks high enough "that the underside of the lid may be clear of the underside of the upper sills, when the lids are opened level. The foremost and after lids to be hung with the sheer of the ship when opened."

**TWO CHECKS THAT SETTLE IT.** (1) The stations: 3 ft 5 in and 7 ft 6 in make 10 ft 11 in, the upper deck's pitch (2 ft 10 in and 8 ft 1 in). The foremost gun-deck port's centre is 19 ft 11½ in abaft the perpendicular, and the first two upper-deck ports' centres are at 14 ft 6 in and 25 ft 5 in, whose middle is 19 ft 11½ in. Two tables on different folios agree to the half inch that every gun-deck port stands midway between two above it. (2) The height: the gun deck is 7 ft 3 in under the upper deck at the side (Folios XIX and XXXII), so the sill is 1.79–1.83 m over the water amidships, against Folio I's 6 ft 0 in (1.83 m).

**THE PLATE.** Asow (`build/staging/r381/asow.png`, a 6x crop of x 630–950, y 1890–2080): over each lower port an ochre lid stands out level from the top of the opening, and the ports lie wholly inside the lower ochre band. All 14 of the model's ports do too, by 0.10–0.44 m at the foot and 0.18–0.39 m at the head, and none touches a wale. Nothing in the paint was changed to make them fit.

**WHAT CHANGED** (`web/js/hull.js`, `web/shaders/HULL_FRAG.frag.glsl`, `web/data/vessels.json`, `Research/audit-hulls.js`; scripts `build/staging/r381/scripts/r381_edit.py`, `r381_rec.py`, `r381_lids.py`, `r381_audit.py`, `r381_audit2.py`; every replacement asserted):
1. **`tierPorts[0]`** recorded, with `deckBelowM` 2.2098 and `aftOpen`. `steelPerpendiculars` takes the length from a tier whose row closes, so the registration is unchanged.
2. **`portRowAt(S, H, R, u)`**: a port's sill and head off the deck at its own station. `tierPortStations` returns `lo`, `hi`, `v`, `x0` and `x1` for each port, and the guns, the cathead and the anchor-lining read them. The shader has a new uniform, `uRecPortV[32]`.
3. **`buildPortLids`** and the PARTS key `portLid`: the plank, the lining, the hinges, the shackle rings, the lead pipes and the port ropes. The plank and the hinges are marked `userData.solid`.
4. **`first.x0`** in the cathead: the old line took the first recorded tier's port width for whichever tier had the foremost port.

**32 of the 33 hulls are identical to HEAD, vertex for vertex** (`same-before.txt`, `same-after.txt`, taken before the lids, which no other hull records).

**AUDIT.** A-PORT-STATIONS gains (f) the sill and the depth off the deck at each port, (g) the whole opening inside its paint band and clear of the wales, (h) two tiers on one pitch stand midway. New rule **A-PORT-LID**: one a side over each port, clear of the head, the record's size, level, outside the skin, no anchor, cathead, channel or deadeye inside it.
- **Proof B** (HEAD's `hull.js`, shader and record, `proofB.out`): 4 problems. 11 upper-deck ports stood off Steel's sill or depth, the worst by 0.15 m, and the shader had no `uRecPortV`. The two about the anchor-lining come from the new audit asking the old builder for a field it does not have, and are not faults of HEAD.
- **Proof D** (the new `hull.js` with the sills 0.25 m low, the stations 0.09 m aft, one lid let into the side, one 0.3 m off, one 0.2 m low, one missing, `proofD.out`): 8 problems, at least one for each injection.
- **Final audit: 33 hulls, 0 problems** (`audit2.out`, :8149).

**WITNESS** (`build/staging/r381/wit/`, UI hidden): `set110-pair.png`, before over after (the lids' tops were then too pale, and were darkened to the band's own tone afterwards). `bow65-lids.png`, from the bow. `q125-lids2.png`, from the quarter. The final colour is in `run1/shipwright.png`.

**RULE 0** (`wit/q125-lids2.png`). Does this read as a rendered world rather than a chart? Yes: a two-decked warship with furled sails on open water, a low coast behind and another ship beyond her bow. Three facts a viewer can read off it: (1) she carries two full tiers of guns, with one in every port; (2) the lower tier's ports have shutters that are hauled up by ropes, and the upper tier's have none; (3) each lower port stands between two upper ones.

**NOT DONE, and why.** Folio XIX's aftside figure does not close on the length (`tierPorts[0].contested`; other rates' rows do not close either). The half-ports of the upper deck, which Asow shows. The guns of both tiers are one class size, although a 74 carried 32-pounders below and 18-pounders above. First paint stands at 8.57 MB of a budget of 8.6, so the next round that adds text to `hull.js` or `vessels.json` must look at the build's figure first.

**FOR r382:**
1. **Draw Steel's sheer rail** (r380's item 1). The ports now follow the deck, so `hullSurface.sheer` can be parted from it. The paint bands, the wales, the hawse-holes and the cheeks still ride v and need the same treatment: a reference line parallel to the deck.
2. **The guns' sizes by tier**: record the 74's own, 32-pounders on the gun deck and 18-pounders on the upper deck. Muller's and the 1743 establishment's lengths are in `build/staging/r361/dl/muller1768.txt`. The gun's length and radius are 0.19 and 0.017 of the beam on every tier of every hull.
3. **The roundhouse's remainder** (r380's item 3): ladders, hance, gangways, and the quarterdeck rail cap that ends at u 0.965.
4. r379's items 2–4 still stand.

**RATCHET RECEIPT (r381).** Predicted movers: the five `shipwright*` frames, and `ship-steamer` if the 74's quarter shows at its left edge. Live stamp at build: 1796064150.
