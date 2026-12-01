
## Round 396 — 2026-12-01 — A ship's shadow now lies on the water, and every ship at sea rides the water that is drawn under her. Until this round a hull at sea was floated on the waves of another part of the sea, up to 2 m over or under her own, with her pitch and her roll exchanged; the dugout's shadow, the first time it was drawn, stood clear of her hull and showed it. The Action's sea ends at its shore, where streaks of water lay across far low land and the polders behind Dunkirk were open sea. Whitecaps cover the share of the sea that has been measured; in a force 6 they had covered four times that, in level bands.

**Queue check: August's second list stands worked in full (r57).** The round took r395's items 0, 1, 2 and 4 and the dugout of item 3. It opened at 06:07 with 0.26 GB free and a load of 6.

**THE DISK, and what was not deleted.** The first `rm` of old scratch (`Research/baselines/_spin`, 2.8 GB, gitignored, August) was refused by the permission check, which asks for August's approval. Nothing of any earlier round was deleted. Space was made without losing a byte: `scripts/compress.py` replaced 1,713 untracked text snapshots by copies compressed in the filesystem (0.74 GB), and `scripts/dedupe.py` made 1,205 byte-identical untracked files share their blocks (1.26 GB named, 0.7 GB measured). Each was compared byte for byte before the swap. Both can be run again. **For August: `_spin` is 2.8 GB of per-run scratch that `spin_capture.py` makes again; deleting it needs your word.**

**WHAT CHANGED** (`web/shaders`, `battle.js`, `passage.js`, `sea.js`, `shipwright.js`, `hull.js`; script `r396_edit.py`, re-runnable on the saved HEAD files, every replacement asserted):
1. `SHADOW.chunk.glsl`, taken out of `LIGHT.chunk.glsl`, and `SEA_FRAG` includes it. In a ship's shadow the light that comes back out of the water, the glitter and the white water lose the sun and keep the sky's share; what the surface reflects is the same. The seas of the Shipwright and the close-up are `ShipMaterial`s. A point past the far side of the map is behind everything in it, so a long shadow is not cut off.
2. `rideSea` in `passage.js`, at all three places that float a hull at sea. `SEA_VERT` takes its waves at the patch's point plus `uDrift` and carries each point of the surface sideways; `floatShip` was given neither. Her axis was given as the yaw, 90 degrees out, and the two angles that came back were put on the wrong axes. `restAt` in `sea.js` finds the water that stands at a point now.
3. **The Action's shore.** The sea leaves every pixel whose ground is land on the battle's own raster (`uHasDepth` 2), and the land leaves the rest, but for what its own chord stands over the water there. Behind both, the whole of the water is drawn once more with no depth written, so a gap between the two meshes shows water; the first attempt showed sky along every coast.
4. `closeBasins` in `battle.js`: ground below sea level is sea only if the sea reaches it. It raises 77,380 cells of 1,534,878 at Gravelines, 84,305 at Myeongnyang, 27,461 at Lepanto and 26 at Salamis, in the grid the ships ground on and in the pixels alike.
5. **Whitecaps.** Monahan and O'Muircheartaigh (1980): W = 3.84e-6 U^3.41. A breaker stands where the crest is high against this sea's own waves and in a patch some tens of metres long, cut at the height that share stands above, with the cut fitted to this model's thin tails (`scripts/fit.py`). Before, the crest was in metres against a fixed 0.9.
6. The Action's water has the wind its ships sail in (`BT.tws`, 12.3 m/s in a force 6); it had 2.5 + 1.9 F (13.9).
7. `DECK_FRAG`: a seam is the share of the pixel it covers (`lineCov`), on a footprint that knows how the deck lies to the eye. The rows of black dots were a 10 mm line read at one point of each pixel.

**MEASURED** (`measure.out`, the shader's own law over 400,000 points):
| wind | measured (Monahan) | drawn | before r396 |
|---|---|---|---|
| 4 m/s | 0.043% | 0.037% | 0.00% |
| 7 m/s | 0.292% | 0.303% | 0.32% |
| 9 m/s | 0.689% | 0.734% | 2.83% |
| 12.3 m/s | 1.999% | 2.008% | 8.89% |
| 15 m/s | 3.934% | 3.671% | 10.39% |

A seam of 15 mm on a 150 mm plank gives a mean of 0.1000 at every footprint from 2 mm to 1 m, and no variation at all from a plank's width up.

**AUDIT.** New: the water's part of A-SHADOW (drawn level under a light, with and without a square that stops it), **A-SHORE-ONE** and **A-RIDE** (a short boat on a drifted sea at five headings and three times: the water at her bow, stern and sides is at her own level there).
- `a1.out`: **33 hulls, 0 problems**, :8149, the tree of the first push. The two later changes (the breaker law's constants, `rideSea`) touch no hull; the scene rules were run again on them.
- **Proofs.** `proofs.out`, the scene rules alone: new tree 0 (the water reads 86.7 in the sun, 86.7 under a map, 56.7 behind the square), HEAD 6. `ride.out`, A-RIDE on the source in Node: new 0.061 m; with no drift 2.02 m, with the axis as the yaw 0.37, with pitch and roll exchanged 0.30, with no resting point 0.15; each is convicted.

**RULE 0** (`run3/sea-dugout-floor.png`, `run3/action-myeongnyang.png`, `wit/n1.png`). Does this read as a rendered world rather than a chart? Yes. Three facts a viewer can read off it: (1) the dugout lies low in the water, because her shadow meets her side and her wake springs from her stem; (2) the strait at Myeongnyang winds between low shores and flats, with islands in it, to hills on the horizon; (3) it is a fresh breeze at Gravelines, because a few crests in a hundred break, scattered over the sea.

**NOT DONE, and why.** Class figures: the sky's 0.38 of the light in the water, the 55 m scale of a breaker's patch. Only the ship the map is laid about throws a shadow on the water: her consorts and the Shipwright's other berths do not. A ship has no reflection in the water. The 1571 lagoons behind Lepanto are closed basins to `closeBasins` where their channels are narrower than the 30 m raster; they are drawn as flats.

**FOR r397:**
1. **The Action's waves do not grow with its wind.** Its wave table is the 7 m/s sea on every day, and its ships are not floated on it: `o.position.y` is a sine of its own. Set `uWave` from `BT.tws` (with the fetch the strait allows, not a fully developed sea) and float every ship with `floatShip`, in one change. `rideSea` is the pattern.
2. **A thin white line on the horizon** at Myeongnyang (`run3/action-myeongnyang.png`, x 1460-1800): sky between the sea's edge at 26 km and the land beyond it.
3. The distant sea's ripples lie in long level bars (the Action and the close-up): the wave normal is a vertex's, and the rings are wider than the waves. Take the normal in the fragment from `vRest`, each wave faded by the pixel it must fill.
4. r393's items 2 and 3 (the push over a top; the roach of a square sail's foot) and the carried list in r393's item 4.

