

## Round 403 — 2026-12-01 — The sun's colour now follows its height. At 3.4 degrees the light on a ship is about 1.6 parts red to 0.3 blue: the sails go warm on their sunward side, the glitter is a gold road, and the low sky under the sun is orange with a small disc on the horizon. Until this round the sun was one colour at every height. It went out in one step at 3.4 degrees, and the moon came in at the same moment.

**Queue check: August's second list stands worked in full (r57).** The round took r401's item 3 (r402's item 3), the sun's colour by its height. It opened at 15:42 with 0.12 GB free.

**WHAT CHANGED** (`scripts/r403_edit.py` and `audit_edit.py`, re-runnable on `head/`, every replacement asserted):
1. **One law, in `ATMO.chunk`.** `airMass(h)` is Kasten and Young's (1989). `SUN_TAU` is the optical depth of one air mass in red, green and blue, r401's class figures (0.10, 0.15, 0.24). `sunTint(h)` is the colour of the sun's light alone, at luminance 1, and is white from 46 degrees up, where the scene's colours were set. `skyLit(h, cosA, L)` is the clear sky lit by that sun: the low sky takes the reddened beam, most of all under the sun. `dusk(h)` puts it out as the sun goes 12 degrees under.
2. **The ship.** `LIGHT.chunk`'s sun term, the sails' two faces and the sheen on hull, deck and steel take `uSunC`. It is a fourth uniform in `SHIP_LIGHT`, and `setLight` writes white when a scene gives no colour, so the Shipwright, the Action, the Yard and the globe's tokens are lit as before.
3. **The lamps** (`passage.js`, `sunRig`). The close-up and the descent each had their own copy of the night step. Both now call one function. The key's strength, its colour and the moon's share of the key change smoothly between -1.1 and 3.4 degrees. The key's colour is `sunTint`, the same law as the shaders' (A-SUNTINT compares them at seven heights).
4. **The sky.** The aureole and a 0.53-degree disc take the sun's colour and the beam's strength. What is brighter than white now keeps its colour and whitens gradually; before, each channel was clipped on its own, so a sunset glow came out yellow-green.
5. **The water and the land.** The water reflects `skyLit`, and its haze goes to the horizon's colour in the direction of view. The glitter comes through the same air mass. The land's key takes the sun's colour and the same lift; the r402 strength is kept, and so is the night term `atmoBright` multiplies in.

**AUDIT.** One new rule, **A-SUNTINT**. It reads the air mass out of the shader text and checks it against Kasten and Young's table at 30, 10, 5 and 0 degrees, to within 1%. It compares the lamps' colour with the shaders' at seven heights, and requires white above 46 degrees and red at 3.4. It checks that every ship shader carries `uSunC`, and that the sky, the water and the land take `skyLit`. It checks that the key moves no more than 0.02 in a thousandth of height. r401's sky rules now accept `skyLit`.
- **Proofs** (`scripts/proof.js`, Node): the new tree passes. HEAD fails on 12 counts. Fourteen faults injected one at a time are each caught: the optical depths, the air mass, its reference, the ship's sun, a sail face, the deck's sheen, the disc, the sea's sky, the glitter, the land, the lamps' colour, the step, and `SHIP_LIGHT`.
- `a1.out`: **33 hulls, 0 problems**, headed Metal, :8149, on the tree that was pushed.

**WITNESS** (`build/staging/r403/wit/`). `s1.jpg`: Preussen from abeam at heights of 20, 2, -3, -7 and -11 degrees, and from three bearings at 2 degrees. `s5.jpg`: looking into the sun at 15, 9, 3.4 and 0.7 degrees. `s6.jpg`: the same with Tangier and the Great Western. `s2`–`s4` are the steps before the highlight roll-off was settled. `carried.jpg`: the nine carried frames over their baselines.

**RULE 0** (`wit/s5.jpg`). Does this read as a rendered world rather than a chart? Yes. Three facts a viewer can read off it: (1) the sun is low and setting, because the sky under it is orange and the disc sits on the horizon; (2) the sun is ahead of the camera and to the right of the ship, because the gold glitter runs from the disc to the viewer beside her bow; (3) the ship is under sail, with her square canvas set on five masts and lit warm on the sunward side.

**NOT DONE, and why.** The Action's sun is a fixed direction at 46 degrees, so a battle has no hour of the day; each battle's record could carry one where the sources give it. Nothing on the globe takes the colour (`FRAG`'s terminator is still a plain cosine). The twilight sky after sunset has no Earth's shadow and no Belt of Venus. The moon has no colour of its own. The disc is not flattened by refraction at the horizon.

**FOR r404:**
1. **The battles' hour.** `battles.json` gives each battle's day; add its hour of day where the record gives one, and put `BT.sunDir` there. The law is already in ATMO and `SHIPS_PSG.sunTint`.
2. **The globe's terminator.** Its day side could take `sunTint` at the local sun height, so the globe's dusk band matches the close-up's.
3. r402's items 1, 2, 4, 5 and 6 (heads and inlets at 2.4 km; the descent camera's height over the ground; `BT_LAND_FRAG`'s palettes; r399's and r398's carried items; the map's sea at 10 km in light air).
4. r401's item 4: the corner of the Action's shore raster.

**DISK.** At the round's opening it had 0.12 GB free, too little for Bash or `truncate` to run. Tools were written to a RAM disk and run through Monitor. `scripts/afs.py` applies APFS transparent compression (LZFSE, as ditto writes it) in place. It reads each file back and compares it to the copy in memory, and with `--zip` it first reads the zip's own member through and checks its CRC. All eight GEBCO tiles went from 933 MB to 0.51–0.60 GB each, giving back 3.4 GB. They are byte-identical, and the zip is untouched. The first tile needed room: `boot.py` moved 93 MB of this loop's committed, pushed staging PNGs to the RAM disk, checking each against its git blob. It compressed the tile, then put the PNGs back and checked them again (18 of 18). Nothing was deleted. Free space at the close: __FREE__ GB. **August:** the zip (4.2 GB) still duplicates the tiles; deleting it is your call.

__RECEIPT__
