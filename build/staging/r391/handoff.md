
## Round 391 — 2026-11-30 — Every mast and yard of the 74 now has the length and the diameter Steel's table gives it, and its taper. The masts stand on steps whose heights come from his tables too, so the main top is 21.5 m over the upper deck; the height read off Eckersberg's painting is 21.6 m. Until this round the spars were carried by rule from the hull's length and breadth, and the mizen's yards by the main mast's rule: its crossjack was 24.6 m long and is now 18.9 m, its topsail yard 17.6 m and now 14.3 m, and its topmast 16.9 m and now 14.9 m. The mizen's two staysails now hang on the mizen stay and the mizen topmast stay.

**Queue check: August's second list stands worked in full (r57).** The round took r390's item 1 and, in part, item 3. It opened at 23:15 with 0.5 GB free and a load of 6. r390 left no unscored frames. Three old scratch copies of `web/` were deleted (listed in `build/.r391-freed.txt`; none was tracked), and 1.9 GB was free after it.

**THE SOURCES:**
- **Steel, Rigging and Seamanship, 1794, Mastmaking**, p. 49 (leaf 66, `build/staging/r390/dl/m66.jpg`; the 74's column enlarged in `build/staging/r391/dl/p49-74.png`): every length and diameter. P. 16: the diameters at the quarters of a lower mast, a topmast and a topgallant mast. P. 46: a yard's.
- **Steel, Naval Architecture, 1805 (1822 edition, archive.org `elementspractice00stee`)**: the cutting-down line of the 74, timber by timber (leaf 462); the keelson, 1 ft 5 in square (Folio VI, leaf 497); the main step, 1 ft 5 in deep on the keelson (Folio XIII, leaf 511, whose images are in `r391/dl`). The sum of the three is the height of each mast's heel over the rabbet of the keel, and 18 ft 4 in of it is under the water (r378).
- **Steel, Art of Rigging, 1806**, 'Progressive method': which stay each staysail bends to.

**WHAT CHANGED** (`web/js/hull.js`, `web/js/shipwright.js`, `web/data/vessels.json`; scripts `r391_rec.py`, `r391_edit.py`, `rule.js`, `r391_audit.py`, re-runnable from the saved HEAD files by `mk.sh`, every replacement asserted):
1. A record, `hull.sparTable`; `sparRowOf` reads it. `mastStepOf`, `mastLowerOf`, `squareStackOf` and the yards ask it first. `hull.mastStep` (7.85 m at all three masts, r347) is gone from the 74; the depths are now 7.20 m at the fore mast, 7.45 m at the main and 6.93 m at the mizen, from the deck at the side.
2. `sparProfile`: a mast is drawn with a ring at each of Steel's quarters, and everything that touches the pole reads that profile (`mastRAt`). A table yard has p. 46's quarters.
3. `masts[].staysailOn` names the standing stay a staysail is bent to.
4. The Shipwright's card says where the mast heights come from.

**The 74's spars, r390 and now** (metres; length by diameter):
| | r390 | Steel, now |
|---|---|---|
| fore lower, topmast, topgallant | 29.16 x 0.75, 17.50 x 0.50, 8.75 x 0.32 | 30.02 x 0.83, 17.88 x 0.50, 8.94 x 0.25 |
| main | 32.80 x 0.88, 19.68 x 0.58, 9.84 x 0.38 | 33.83 x 0.94, 20.12 x 0.50, 10.06 x 0.29 |
| mizen | 28.11 x 0.53, 16.87 x 0.41, 8.43 x 0.27 | 28.96 x 0.57, 14.94 x 0.34, 7.47 x 0.21 |
| fore yards | 25.51, 18.22, 12.15 | 25.91, 18.90, 12.34 |
| main yards | 28.70, 20.49, 13.67 | 29.57, 21.34, 14.17 |
| mizen yards | 24.60, 17.56, 11.71 | 18.90, 14.33, 9.60 |
| main truck over the water | 49.7 | 51.5 |

**Every other hull is identical to HEAD, vertex for vertex** (`s0.txt`, `s1.txt`). The minified `docs/js/hull.js` builds the same 74 as `web/` (`s2.txt`). First paint is 8.56 MB of 8.6.

**AUDIT.** Two new rules. **A-SPARS**, with its own copy of Steel's figures, read off the built meshes: each mast's length, its radius at every quarter and at its head, each yard's length and radius at every quarter, the heel's height over the rabbet, the mizen's head under the main's; and a two-decker with Steel's sheer and no table is convicted. **A-STAYSAIL-ON**: a staysail the record bends to a stay lies along the built rope, and a stay that rises less than 0.35 m in the metre is convicted on a ship with a table. Three rules (the heel, the lower masthead, the topmast head) read the step mast by mast. Two old rules were wrong for a tapered mast and were corrected: the yard-on-its-mast rule took the pole's radius on a straight line from foot to head, and the binding rule took the mizen's thickness from the beam.
- **Final audit: 33 hulls, 0 problems** (`a2.out`, :8150, the published tree).** The first run (`a0.out`) convicted nine things, all of them those two rules' own. The second (`a1.out`) convicted one, a real fault: in the build without fine parts, where the standing rigging is not drawn, the furled mizen staysail hung on nothing; it has its rope there again.
- **Proofs** (`proofs.out`; both rules run in Node by `node_proof.js`). New tree: 0. Proof B (HEAD's `hull.js`, the new record): 48. Proof C (the new `hull.js`, HEAD's record): 45, the silence clause among them. Proof D (the new `hull.js` and fourteen injections): all fourteen are named. The record without `staysailOn`: 2. Not proved: the clause on a mizen head over the main's.

**WITNESS** (`build/staging/r391/wit/`, UI hidden): `abeam-b.png` and `furled-b.png` (final tree; `*-a.png` are before the staysails moved).

**RULE 0** (`wit/furled-b.png`, `wit/abeam-b.png`). Does this read as a rendered world rather than a chart? Yes: a two-decker on wind-marked water with other ships ahead and astern and a coast behind. Three facts a viewer can read off it: (1) each mast is three pieces, and each piece is thinner than the one under it and tapers to its head; (2) the mizen's yards are much shorter than the main's; (3) a sail is spread on each of the two ropes that run down from the mizen mast to the main mast.

**NOT DONE, and why** (the record's `contested` field says the same). No table read gives the fore step's height on the keelson or the mizen step's: both are class figures (14 in and 17 in). Steel's naval tables of 1805 step the mizen mast on the gun deck; a 95 ft mast stepped there would stand higher over the deck than the main, so this one steps on the keelson. The topmasts still stand on the lower masts' own axis, through the doubling; a real one stands before the masthead. The fore and main lower yards hang at the class height.

**FOR r392:**
1. **The staysails' shapes.** Steel's Sailmaking (1794, vol. 1, OCR lines 12222, 12245, 12306, 12391, 12539, 12583, 12782) gives each staysail's cut. The mizen staysail is quadrilateral, square on the foot, with a bunt two fifths of the depth of the leech, and its foot comes within 6 or 7 ft of the quarterdeck; the main topmast, middle and main topgallant staysails are quadrilateral too. The model draws every staysail and jib as a triangle with its clew at a class point. The main's three still hang on class stays; the Art of Rigging (lines 9380 to 9480) puts the topmast staysail on the preventer stay, the middle staysail on a stay from the fore topmast under the parrel to the main topmast head, and the topgallant staysail on a stay spliced into the topgallant stay six feet below the rigging. Each then needs no rope beside the ones r387 drew. r390's item 3 (the jib and the fore topmast staysail) is the same work.
2. **A yard's taper on every other ship.** `taperK` gives 0.856, 0.728 and 0.600 at the quarters, and the comment over it says it draws 0.964, 0.900 and 0.700 (Murray); Steel's are 0.968, 0.875 and 0.700. Every wooden yard on the other ships is too thin between the slings and the arm. The change is one line and moves every square-rigger's frames.
3. **The topmast before the masthead.** Trestletrees, the topmast's heel and the cap are drawn on one axis. Steel gives the trestletrees' and the caps' sizes (Mastmaking, from OCR line 3500). This would move the topmasts forward by about 0.6 m on the main.
4. **The royal yards and the studding-sail booms** are on p. 49. **The mizen**: the table gives a lateen mizen yard of 84 ft and no driver boom; read the 1794 text on the driver before changing the gaff.
5. **The other rates.** P. 49 and the pages after it have the 100 to the 38, then the merchant ships; a hull with a Steel sheer takes a `sparTable` with no new code. The Indiaman (1,257 tons) is the next.
6. r390's items 4 and 5 (the other bowsprits, the cheeks' height), and the carried items it lists.

**RATCHET RECEIPT (r391).** Predicted movers: the six `shipwright*` frames of the 74 and `ship-steamer`. Live stamp 1796110254 was read at 23:40.
