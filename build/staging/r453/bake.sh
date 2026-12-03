#!/bin/zsh
# r453: fine (30 m) and wide (150 m) patches for 5 Aug 1588 (Beachy Head), 16 Sep 1571 (Messina strait), 27 Sep 1571 (Corfu)
cd /Users/augustgweon/Ships
S=build/staging/r453
one() { # name lon0 lat0 lon1 lat1  wlon0 wlat0 wlon1 wlat1   (OSM bbox is s w n e)
  python3 Research/bake-shore.py --lon0 $2 --lat0 $3 --lon1 $4 --lat1 $5 --out $S/$1.png > $S/b-$1.log 2>&1
  python3 Research/bake-shore.py --lon0 $6 --lat0 $7 --lon1 $8 --lat1 $9 --mpp 150 --out $S/$1-wide.png > $S/b-$1-wide.log 2>&1
  python3 Research/floor-sea-level.py $S/$1-wide.png $S/$1-wide.f.png >> $S/b-$1-wide.log 2>&1
  python3 build/staging/r452/fetch_osm.py $S/osm/coast-$1.json coast $3 $2 $5 $4 > $S/o-$1.log 2>&1
  python3 build/staging/r452/fetch_osm.py $S/osm/cliff-$1.json cliff $3 $2 $5 $4 >> $S/o-$1.log 2>&1
  echo done $1
}
one beachy   -0.10 50.62 0.78 50.90   -0.35 50.35 1.00 51.20 &
one messina  15.38 37.93 15.78 38.32   15.05 37.70 16.12 38.50 &
one corfu    19.72 39.42 20.18 39.82   19.42 39.20 20.45 40.00 &
wait
echo ALLDONE > $S/bake.done
