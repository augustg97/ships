
## Round 385 — 2026-11-30 — The 74's quarterdeck and forecastle now have the fittings Steel tabulates: a breast rail at each end of the waist, the belfry and its bell, the steam gratings and the galley funnel, a ladderway on each deck, the gratings before the great cabin, and the brace bitts. Until this round both decks were bare plank from end to end, and each ended at the waist in a solid black wall 1.0 m high.

**Queue check: August's second list stands worked in full (r57).** The round took r384's item 2 and the brace bitts from its item 1. It opened at 15:19 with 2.1 GB free and a load of 7. r384 left no unscored frames. `build/staging/r384/run1` was deleted.

**THE SOURCES** (Steel, 1822 ed., archive.org `elementspractice00stee`; page images in `build/staging/r385/steel/`, whole pages `ovNNN.png`; the 74-gun column):
- **Folio XLII, leaf 569**: quarterdeck 90 ft long, 26 beams sided 10 in; breast beam 1 ft 3 in by 1 ft 1 in; ladderway before the capstan 3 ft 0 in by 5 ft 2 in; gratings 5 ft 0 in athwart; brace bitts' heads 10 in square, 3 ft 9 in over the deck.
- **Folio XLIII, leaf 571**: their cross-piece; coamings; steering wheel; the breastwork (upper rail 3 ft 6 in over the beam); the ladderways' newels and rails. **Folio XLIV, leaf 573**: those rails' heights.
- **Folio XLVI, leaf 577**: forecastle 50 ft long, thirteen beams; its breast beam; the ladderway at its fore part, 2 ft 0 in by 5 ft 7 in.
- **Folio XLVII, leaf 579** (merchants on 580): steam gratings, the chimney funnel's coaming (2 ft 6 in square, its top 7 ft 9 in over the upper deck), fore jeer and topsail sheet bitts, breast stanchions, belfry.
- Book II (djvu 17556–17600, 17912–17935) says where each stands.

**WHAT CHANGED** (`web/js/hull.js`, `web/data/vessels.json`; scripts `r385_edit.py`, `r385_rec.py`, `r385_audit.py`, re-runnable from the saved HEAD files, every replacement asserted): a record, `hull.deckWorks`; `deckWorksLayout`, which derives every station; and `buildDeckWorks`, which draws them. `buildGrating` takes a deck's own line (`h.line`) and can leave out the board (`h.open`, a ladderway). Where a record gives an island a breast rail, `buildIslands` ends its wall at the deck's edge. The breast beam under each end is drawn too; r345's note said that it was not.

**Checked against other parts** (`scripts/clash.js`, set and furled): no mast, gun, capstan, boat or fife rail stands in any of them. The breast rails' ends let into the bulwark stanchions. The probe also tests ropes. One passes through a work: with the sails furled, the main tack crosses the end of the quarterdeck's breast rail at the side (16 triangles). The audit rule does not test ropes.

**Outside these parts and the islands' own meshes all 33 hulls are identical to HEAD, vertex for vertex** (`same-a.txt`, `same-b.txt`; the hulls that do not build in Node are the same as in r384).

**AUDIT.** New rule **A-DECK-WORKS**, with its own copy of the figures: every work built; its height over the island's deck mesh by ray; its clear sizes; nothing standing in it and no two in one place; no wall over the deck's edge where the rail stands; and a timber hull with islands whose record has no `deckWorks` is convicted.
- **Proof B** (HEAD's `hull.js`, the new record, `proofB.out`): 17 problems, one for each mesh that HEAD lacks.
- **Proof D** (the new `hull.js` with eleven injections, `proofD.out`): 48 problems. Ten injections are named. The eleventh moved the brace bitts 0.75 m forward, where nothing stands, and passed; Steel gives no distance for them. The clauses on silence (no `deckWorks`) and on a rail that does not cross its deck are not proved.
- **Final audit: 33 hulls, 0 problems** (`a0.out`, :8149, on the final tree).

**WITNESS** (`build/staging/r385/wit/`, UI hidden): `s74-a.png`, `s74q-a.png`, and `crops.png` (both at fitting scale). The before is `build/staging/r384/wit/s74-a.png`, the same camera.

**NEW FRAME: `shipwright-decks`**, the 74's weather decks from the starboard bow. The older standing cameras on her either lie too low to show a deck or put it under the panels.

**RULE 0** (`wit/s74q-a.png`). Does this read as a rendered world rather than a chart? Yes: a planked ship with red gun carriages on deck, and wind-marked water to the horizon's side of her. Three facts a viewer can read off it: (1) the middle of the ship is open, and a rail guards the edge of the deck at each end of the opening; (2) the cook's chimney comes up through the forward deck between two gratings; (3) the bell hangs in a frame at the after edge of that deck, over the men at the capstan.

**NOT DONE, and why** (the record's `contested` field says the same). The ladders in the ladderways: the deck mesh has no hole, so each shows a dark opening. The scuttles beside and abaft the main mast, the gangways along the waist, the steering wheel under the roundhouse. The belfry's stanchions are plain boards 2 ft 1 in broad, because the table gives no shape. Two of the four gratings before the ladderway are drawn: the main capstan's station is Bellona's (1760), and the brace bitts stand where the other two would be.

**FOR r386:**
1. **The fife rail at the foot of each of the 74's masts is a class figure of a later time**, and Steel gives bitts there: fore jeer and topsail-sheet bitts round the fore mast (Folio XLVII: 1 ft 0 in square, 3 ft 10 in over the deck, cross-pieces 7 in by 9 in), main jeer and topsail-sheet bitts on the upper deck (Folio XXXIV: 1 ft 1 in square, 2 ft 8 in, cross-piece 1 ft 10 in over the deck, ends 2 ft 0 in without; their heads tenon into the quarterdeck's beams), and knee bitts on each side of the mizen. The rig belays to the fife rail's pins (`addFifeRail`, `leadTo`), and A-FIFE, A-BELAY and the gear rules read it, so the change is to the belaying points: pins and cross-pieces recorded per mast in the same `BELAY` pool.
2. **The ends of the raised decks on other timber ships.** Only the 74 has `hull.islands` among them; the others' raised decks are castles (`castleTopAt`). Look at each from above for a deck edge with no rail: the galleon, the carrack, the fluyt, the Indiaman, the clipper. Steel's merchant columns (leaf 580) give breast stanchions, rail and belfry.
3. A hole cut in a deck mesh under a ladderway or an open hatch, with the ladder in it.
4. The main tack through the end of the quarterdeck's breast rail, in the furled build.
5. r384's items 3 and 4 (the lattice at a distance; the hatch search and lateen sails), and its item 5.
