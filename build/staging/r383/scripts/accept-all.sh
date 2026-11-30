#!/bin/bash
cd /Users/augustgweon/Ships
a() { python3 build/staging/r383/scripts/accept.py run1 "$1" "$2" "$3" "$4"; }
L="her boat is Steel's long-boat (lower ends, keel, ribs and thwarts) and stands on its skids on the deck"
a shipwright 0.083% "the 74's boat over the waist is Steel's long-boat" mv1.png
a shipwright-furled 0.487% "the 74's boat over the waist is Steel's long-boat" mv1.png
a shipwright-hounds 0.099% "the 74's boat, seen through the timeline band (recaptured: the first capture lost a script to a connection reset)" mv3.png
a ship-slave-ship 0.245% "$L; the boat is 5.8 m where it was 4.4 m, and the capstan moved forward clear of it" mv1.png
a ship-carrack 0.083% "$L" mv1.png
a ship-wyoming 0.271% "$L; 9.75 m where it was 13.3 m, in the next gap abaft" mv1.png
a ship-junk 0.272% "$L" mv1.png
a ship-dhow 0.077% "the junk's boat, through the card, in the next berth" mv1.png
a ship-trireme 0.541% "her boat is gone (hull.skidBoat false, the Athenian inventories)" mv2.png
a aboard-coast 0.068% "the Syracuse trireme's boat is gone; 0.042% of this stood at HEAD already (runH), the dark wale bands of an older sub-gate change" mv2.png
a ship-clipper 0.100% "$L" mv3.png
a ship-endurance 0.074% "$L" mv3.png
a ship-treasure 0.104% "$L" mv3.png
