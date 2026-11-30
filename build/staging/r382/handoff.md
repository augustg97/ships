
## Round 382 — 2026-11-30 — The 74's guns are now Falconer's, and every gun that stands on a deck has its breeching and tackles. The lower deck has 32-pounders, the upper deck 18-pounders and the quarterdeck 9-pounders. Until this round one gun, sized as a fraction of the beam, served all three decks. Looking at the result found two faults that no rule had seen, and both are fixed. The hind trucks of the upper-deck guns were sunk 10 cm into the deck's planks. The boat in the waist was a shell drawn on its outer face only, with nothing in it, so from above it was one curved plank with the deck showing through; fifteen ships had the same boat.

**Queue check: August's second list stands worked in full (r57).** The round took r381's item 2 (the guns' sizes). It opened at 11:32 with 2.8 GB free and a load of 2. r381 left no unscored frames. `build/staging/r381/run1` was deleted.

**THE SOURCE** (Falconer 1769, `build/staging/r172/falconer.txt`):
- Lines 13421–13432: "Ships of the third rate carry from 64 to 80 cannon, which are 32, 18, and 9 pounders"; the 74 and 70 carry 9-pounders on the quarterdeck and forecastle.
- Lines 4375–4390, "Length and weight of iron guns used in the sea-service, according to the mensuration in 1753": 32-pounder 9 ft 6 in, 18-pounder 9 ft 0 in, 9-pounder 8 ft 5 in.
- Muller (lines 3405–3426, 7130–7134) gives the bores: a 9 lb ball is 4 in across, and the bore is 21/20 of the shot. 6.41, 5.29 and 4.20 in.
- **A check by weight** (`scripts/r382_weight.js`): the barrel turned to Armstrong's rule, in Muller's cast iron, weighs 2,067 kg against Falconer's 2,099 for the 18-pounder and 1,197 against 1,195 for the 9-pounder. The 32-pounder comes out at 3,254 against 2,741 (`guns.contested`). Robins, quoted in the same article, says the 32-pounders had less metal in proportion than the smaller guns.
- Steel's Folio XIX gives the gun deck's "weight of metal intended to carry" as 36 pounders. Falconer's 32 is drawn (`guns.contested`).
- Breeching and tackles: Steel, *Elements and Practice of Rigging* (1794), GUN-TACKLES (r371's text, vol. 1 lines 25680–25700), and Falconer, BREECHING. Steel's exercise (vol. 2, line 15952) has the falls "laid along-side the carriages in neat fakes".

**WHAT CHANGED** (`web/js/hull.js`, `web/data/vessels.json`, `Research/audit-hulls.js`; scripts `build/staging/r382/scripts/r382_edit.py`, `r382_rec.py`, `r382_audit.py`, each re-runnable from the saved HEAD files, every replacement asserted):
1. **`hull.guns`** `{tiers: [{lb, lenM}], islands: {lb, lenM}}` and `gunSize`. A hull without it keeps the class size.
2. **The trucks stand on the deck under them.** `deckCamberAt` is the deck mesh's own camber. `gunCarriage` takes `riseAt(s)`: the fore trucks stand on the deck at their axle and the hind at theirs. The deck's height is read at the deck's own station, not the port's (the stem and stern rake). The 18-pounders' axes stand 0.90 m over the deck's edge (0.84 before), by Muller's housing rule, and the trucks take up the rest.
3. **`buildGunGear`**, PARTS key `gunGear`: breeching, two tackles with blocks, falls in four fakes, ring-bolts, cap-squares, for the 42 guns that have carriages. The breeching's length is the length it has with the gun run in until its muzzle is at the side (Falconer); run out, the slack is solved as a bight on the deck.
4. **`buildBoatInside`**: ribs, gunwale, transom rail, thwarts and bottom boards, laid off the boat's own surface, with the shell drawn on both faces.
5. The `gun` card gave a sentence about fleets fighting in line. It now gives the three guns' lengths and weights, and their source.

**Of the 32 other hulls, 30 are identical to HEAD, vertex for vertex, outside the boat's new parts** (`same-before.txt`, `same-after.txt`). The other two, the cog and Ever Given, do not build in Node.

**AUDIT.** **A-TRUCKS-ON-DECK** (the fore and hind trucks' feet against the built deck mesh, by ray; the old test used the height of the deck's EDGE, which is why it passed), **A-GUN-SIZE**, **A-GUN-GEAR**, **A-BOAT-INSIDE** (rays from above at 21 points, thwarts meeting the shell).
- **Proof B** (HEAD's `hull.js` and record under the new audit, `proofB.out`): 32 problems. 55 trucks off the deck, 84 sides of a gun without gear, and 15 ships' boats see-through and without thwarts.
- **Proof D** (the new `hull.js` with a short 32-pounder, a small 9, the hind trucks 5 cm low, a breeching off the side, the gear 6 cm in the deck, a breeching recorded short, short thwarts, a one-faced boat without bottom boards; `proofD.out`): 81 problems, and every injection is named. A-GUN-GEAR's length clause reads the builder's own figure, so it cannot see a builder that measures wrongly.
- **Final audit: 33 hulls, 0 problems** (`audit4.out`, :8149, on the final tree).

**WITNESS** (`build/staging/r382/wit/`, UI hidden): `waist-crop.png`, the waist and the quarterdeck from over the port bow. `clipper-s.png`, the same boat on another ship.

**RULE 0** (`wit/waist-crop.png`). Does this read as a rendered world rather than a chart? Yes: a planked deck under afternoon light with guns, ropes and a boat standing on it. Three facts a viewer can read off it: (1) the guns are held to the ship's side by ropes, with the slack lying on the deck; (2) the waist's guns are larger than the quarterdeck's; (3) the boat is carried on two beams over the capstan and the hatch.

**NOT DONE, and why.** Steel's sheer rail (r380's item 1). The train tackles and muzzle lashings. The Indiaman's guns are still the class size, because no source on disk gives an armament for her year. Sizes of the breeching and tackle ropes are CLASS: Steel's text gives none. The inside of the boat shows shadow stippling where the light grazes the shell.

**FOR r383:**
1. **⚠ First paint is 8.58 MB of 8.6.** The next round must free bytes before it adds any. `docs/js/hull.js` is the largest script.
2. **The galley's and the galleass's bow guns** (`mkGun` in `buildGalleyWorks`) are plain cylinders on plain boxes with no trucks. `gunBarrelGeometry` and `gunSize` are ready for them; the carriage needs a source.
3. **Draw Steel's sheer rail** (r380's item 1, r381's item 1).
4. **The roundhouse's remainder** (r380's item 3): ladders, hance, gangways, and the quarterdeck rail cap that ends at u 0.965.
5. r379's items 2–4 still stand.

**RATCHET RECEIPT (r382).** Predicted movers: the five `shipwright*` frames, `ship-steamer` if the 74's quarter shows, and the Shipwright and Sea frames of the fifteen ships with a skid boat where the boat shows from above (`ship-slave-ship`, `ship-carrack`, `ship-wyoming`, `ship-trireme`, `ship-galley`, `ship-galleass`, `ship-panokseon`, `ship-treasure`, `ship-clipper`, `ship-junk`, `ship-endurance`, the `aboard*` frames of those hulls). The round was built twice: 1796068608 was read live at 12:03, and the final build is 1796070032 (the first capture showed the boat's ribs and thwarts coming through the shell's flat facets as specks; they now lie along the mesh's own edges, 4.6 cm in).
