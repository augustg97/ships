
## Round 438 — 2026-12-03 — A ship in the Action now counts as afloat only where the water under her keel is deeper than her hull draws, metre by metre along her length. Until this round every ship was held to the same test: 2 m of water at her centre and half a metre under the rest of her, whatever she drew. On 8 August off Gravelines eight Spanish ships lay on the edge of the banks with their keels 0.5–3.1 m into the ground. The deepest, ship 37, had her keel 3.1 m into the ground. They now stand 4–33 m farther off the banks, each with water under her whole keel. At Myeongnyang on 26 October the rudder of Korean ship 0, which the model builds 2.25 m deep, 0.4 m below her keel, lay 0.67 m into the ground; she now stands 1.9 m clear. Lepanto and Salamis do not change.

**Queue check: August's second list stands worked in full (r57).** The round took r437's item 1 (sea room). It opened at 00:14 with 7.3 GB free and a load of 2.8.

**WHAT ITEM 1 ASKED, AND WHAT WAS FOUND.** Item 1 asked what water the record or seamanship gives a galley under oars, or a ship at anchor, between herself and a shore, before any margin is chosen.
- For galleys the record gives no margin beyond the water the hull needs. At Lepanto Barbarigo kept the League's left so close to the Aetolian shore that the Ottoman right could not go round it, and Mehmed Siroco, who knew the depths, still put galleys between Barbarigo's line and the coast. A rule that kept galleys a fixed distance off would contradict the one fight at Lepanto that the record places against the shore. Galley 52's stem 2 m off the drawn beach (r437) is therefore not by itself a fault, as long as her keel clears.
- The rule did not test whether the keel clears. `btAfloat` asked for 2 m of water at a ship's centre and half a metre under fifteen points of her waterplane, and the same for every ship. The hulls as built draw 1.29 m (sekibune) to 4.87 m (carrack) (`sole.js`, a Node probe of the fleet build). The trireme draws 1.34 m, the galley 1.81, the galleass 2.76, the panokseon 1.92 at her keel and 2.25 at her rudder, the caravel 2.13. A deep ship could stand on ground that only a shallow one could cross.
- The anchored ship's swing room (cable scope plus her length) is a separate question and was not taken this round (FOR r439, item 1).

**THE STRUCTURE.**
- `web/js/hull.js`, `weldShip`: the pass that already measured the oars and the drawn ends now records the lowest point of the body parts (keel, planking, stem, rudders and the rest of BODY) under the load waterline, for every metre of hull x, as `userData.sole` ([x, depth] pairs). No geometry changes: positions and indices hash identically on all 33 hulls, set and furled, old hull.js against new (`hash.js`, `hash-old.txt`, `hash-new.txt`).
- `web/js/battle.js`: each ship carries `sole`, in metres forward of her centre. `btKeelTop` reads the ground under every second metre of it and returns the ground's height over her bottom, the highest along her. `btAground` is the largest of that, the hull's waterplane over −0.5 m and the oar blades over −0.5 m; `btAfloat` is `btAground ≤ 0`. The 2 m centre test is gone where a ship has a measured bottom. The step a ship takes while the clock runs (btFrame) uses `btAground` too: a step is refused if it leaves her more aground than she was. `BT.soleOld` restores the 2 m centre for the A/B probe and the audit's planted run; nothing in the app sets it.

**MEASURED** (`all.py`, old and new tests in the same page on all 42 days; `ab.json`, `cmp.py`).
- Ship-days with a keel in the ground: Armada 8 → 0 (all on day 10, 8 August), Myeongnyang 1 → 0 (day 2, 26 October, ship 0), Lepanto 0 → 0, Salamis 0 → 0.
- Ships moved, 8 August: ship 37 (42.5 m), 33.3 m, keel 3.11 m into the ground → 1.09 m clear; ship 21, 14.7 m (2.89 → −0.05); ship 35, 12.3 m (1.65 → −0.02); ship 39, 10.4 m; ship 38, 10.2 m; ship 36, 9.8 m; ships 20 and 33, 4.0 m. Myeongnyang 26 October ship 0, 1.9 m (0.67 → −0.27). No other ship-day moves.
- Sum off station: Armada 696 → 785 m (the eight ships stand farther off stations that lie on the banks), Myeongnyang 204 → 206 m, Lepanto 136 → 136 m, Salamis 0 → 0 m.

**AUDIT** (headed Metal; `a1.out`–`a3.out`).
- **A-KEEL** (new). Every ship: the ground under every metre of her built bottom (`s.sole`), on the heading she lies on, plus her depth there, must not stand more than 0.1 m above zero (btKeelTop reads every second metre). A ship with no measured bottom is convicted, since the placement then falls back to the 2 m centre.
- "a helm that ignores the shore" read btFrame's source for `btElevLocal`. The step now calls `btAground`, which reads it, so the first run reported the rule four times on a correct helm. The test accepts either name now.
- This round, Armada day 10, Myeongnyang day 2, Lepanto day 7, Salamis day 2: A-KEEL passes, and each run reports only the two problems every Action-view run reports. The Shipwright run reports 0 problems.
- Planted (`BT.soleOld = true`, the day re-placed): A-KEEL convicts Armada day 10 (8 of 40; ship 21 2.90 m into the ground 5 m abaft her centre, drawing 4.35 m) and Myeongnyang day 2 (ship 0, 0.67 m into the ground 18 m abaft her centre, at her rudder, drawing 2.25 m).

**WITNESSED** (headed Metal, `shot.py`; old and new tests on the same page and camera; `wit/*-ba.jpg`, before on top).
- `g37-ba.jpg`, Gravelines 8 August from 260 m over ship 37. Before, the big ship stands apart on the south edge of the group; after, she lies 33 m back among the ships behind her row.
- `g37lo-ba.jpg`, the same water from 12 m up. After, the centre of the Spanish group stands closer together.
- `g21-ba.jpg`, ship 21 at the tail of the western group moves 15 m in toward the line.
- The banks are still drawn as the same blue as the open sea (r435's item 1), so the frames show ships moving on open water with no shoal visible to say why.

**RULE 0** (`wit/g37lo-after.png`, the full frame). It reads as a rendered sea with a fleet on it, not a chart, but nothing in it shows why the ships stand where they do: the banks under them are not drawn. Three facts a viewer can read off it:
1. About twenty-five ships under sail stand in three loose groups. The large ones carry square sails on their fore and main masts and a lateen on the mizzen.
2. The wind raises whitecaps across the whole water, in patches near the camera and as streaks toward the horizon.
3. The sky is clear and pale, and the horizon is a flat sea line with no land on it from this bearing.

**SPEED.** The keel test reads about forty points where the old centre test read one, and a whole day change on 8 August (btGoDay, headed Metal, the mean of three) went from 135 to 262 ms. btAfloat now reads the centre first against her depth there (`soleMid`) and stops if it fails, which is where most of the berths a search tries fail. The day change then takes 18 ms on 8 August, 11 ms at Lepanto day 7 and 5 ms at Myeongnyang day 1 (`tm.py`). The placements on all 42 days are identical with and without the early exit (`ab1.json` against `ab.json`).

**RATCHET RECEIPT (r438).** Captured with `cap.py` (300 s ready-wait, the tool's SwiftShader capture) and scored with the tool's `compare` (`score.py`). Load was 3–11, 2.5–3.5 minutes a frame. The full ratchet was not run. The hull.js change adds a userData field and moves no vertex (the hash proof above), and only the Action reads btAfloat, so no Shipwright, globe or Sea frame can move. All 11 Action and board frames were captured, before the early exit was added; the placements it gives are identical.
- **action-gravelines** 0.197%: over the gate. The Spanish group at the right of the frame closes up as the eight ships come off the banks (`wit/action-gravelines-ba.jpg`). Accepted.
- Under the gate, and each the same number r437 measured: action 0.000%, action-salamis 0.005%, board-salamis 0.015%, action-night 0.001%, action-fireships 0.001%, action-lepanto 0.012%, action-lepanto-south 0.002%, action-myeongnyang 0.002%, action-neck 0.004%, action-ebb 0.006%. The Myeongnyang frames are days 3 and 6; day 2, where ship 0 moved, is in none of them.
- Build: first paint 8.60 of 8.6 MB, 2,428 bytes under.
- Live stamp __STAMP__.

**FOR r439:**
1. A ship at anchor needs room to swing: her cable's scope and her own length, around the anchor. btAnchored ships (the Armada at Calais on 7 August, the fireship night) are placed as if under way. Find what the record or the seamanship of the period gives for the scope of an anchor cable in the depth those ships lay in, then test the swing circle against the ground and against the other ships.
2. r435's item 1: the patches have no bathymetry. Now that the keel is read against the ground, the fall from 0 to −8 m across one raster cell, and the Gravelines banks at −0.7 to −1.4 m, decide where a deep ship can lie. EMODnet covers Gravelines and Lepanto; KHOA or the Korean tidal-flat survey covers Myeongnyang.
3. r435's item 3: Salamis, the evening and the days after, `eb` toward Phalerum.
4. r435's item 5: the btFleetFits comment's "3.8 m water" patch at Myeongnyang.
5. r436's item 6: Myeongnyang 25 October ships 18–20 and Gravelines 8 August ship 39 (now 150 m) stand off stations that lie on the point and on the banks.
