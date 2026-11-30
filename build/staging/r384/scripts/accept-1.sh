#!/bin/bash
cd /Users/augustgweon/Ships
a() { python3 build/staging/r384/scripts/accept.py run1 "$1" "$2" "$3" "$4"; }
L="the hatches are Steel's sizes with coamings on the deck, and the boat stands over the main hatch on beams that span it"
a ship-carrack 0.120% "$L" mv1.png
a ship-dhow 0.200% "the hatches are Steel's sizes with coamings on the deck" mv1.png
a ship-junk 0.389% "$L" mv1.png
a ship-slave-ship 0.240% "$L" mv2.png
a ship-trireme 0.160% "the hatch is Steel's size at her breadth, with a coaming on the deck" mv2.png
a ship-wyoming 0.267% "$L; five hatches, as her launch reports give" mv2.png
a ship-treasure 0.192% "$L; the mast no longer stands in a hatch" mv3.png
a ship-clipper 0.186% "$L" mv3.png
a ship-endurance 0.098% "the boat is raised to stand over the main hatch" mv3.png
