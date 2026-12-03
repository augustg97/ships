import json
p='web/js/battle.js'; s=open(p).read()
anchor="""              rockS: [0.16, 0.44], bare: [1e5, 2e5, 0.0], shoreHi: 6.0 },
};"""
assert s.count(anchor)==1
new="""              rockS: [0.16, 0.44], bare: [1e5, 2e5, 0.0], shoreHi: 6.0 },
  /* r453: Sussex from Seaford to Fairlight, 5 August. The cliffs from Seaford Head through the Seven Sisters to Beachy Head are
     chalk, whiter than Portland's limestone; the South Downs above them are sheep down and, in August, stubble, paler and drier
     than the Dorset pasture. Pevensey Levels behind the bay are grazing marsh at a metre or two. East of Hastings the cliffs are
     brown Wealden sandstone, which this palette draws as chalk (stated). Shingle at the waterline, as at Pevensey Bay. */
  sussex:   { vegLo: [0.300, 0.330, 0.200], vegHi: [0.370, 0.380, 0.235],
              rock: [0.820, 0.810, 0.760], shoreC: [0.600, 0.565, 0.480],
              rockS: [0.16, 0.44], bare: [1e5, 2e5, 0.0], shoreHi: 4.0 },
  /* r453: the Strait of Messina in mid-September, 1571. Both shores are crystalline rock (gneiss, schist, granite of the
     Peloritani and Aspromonte), greyer than the limestone of the Greek patches. Dry maquis, olive and vine on the lower slopes,
     chestnut and oak higher; no bare summit band: the fine patch tops at 1,240 m and the ground there was wooded. Grey-buff sand
     and gravel at the waterline, as on the beaches either side of the strait. */
  calabria: { vegLo: [0.300, 0.305, 0.200], vegHi: [0.250, 0.290, 0.175],
              rock: [0.500, 0.470, 0.420], shoreC: [0.580, 0.530, 0.450],
              rockS: [0.12, 0.40], bare: [1e5, 2e5, 0.0], shoreHi: 3.0 },
  /* r453: Corfu and the Epirus shore opposite it, late September. Corfu is greener than the Aegean: olive groves and cypress on
     the lower ground (the large Venetian plantings came after 1571, so this colour is the island's later look, stated), pale
     limestone where the ground is steep, and bare grey limestone on Pantokrator above about 450 m and on the Epirus ranges. A
     narrow pale-rock waterline. */
  corfu:    { vegLo: [0.255, 0.290, 0.190], vegHi: [0.330, 0.350, 0.230],
              rock: [0.660, 0.630, 0.560], shoreC: [0.620, 0.580, 0.490],
              rockS: [0.12, 0.40], bare: [450, 800, 0.45], shoreHi: 3.0 },
};"""
s=s.replace(anchor,new); open(p,'w').write(s)

q='web/data/battles.json'; d=json.loads(open(q).read())
a=[b for b in d['battles'] if b['id']=='armada'][0]
L=[b for b in d['battles'] if b['id']=='lepanto'][0]
assert len(a['shores'])==4 and 'shores' not in L
CITE="Terrain Tiles on AWS (Mapzen terrarium), zoom 12: land from SRTM, offshore from ETOPO1. Baked by Research/bake-shore.py at 30 m a cell. Land in OpenStreetMap's sea (ODbL) is cut to water (Research/osm-coast-cut.py)."
TREAT="Baked by Research/bake-shore.py (Terrain Tiles z12, 30 m a cell) with its treatments: water floored to -8 m, sub-2 m specks removed, the coastline smoothed at 90 m. "
WIDE="Terrain Tiles on AWS (Mapzen terrarium, zoom 12, resampled to 150 m/px; land from SRTM, offshore from ETOPO1), baked by Research/bake-shore.py with the fine patch's treatments except the OpenStreetMap cut, and floored by Research/floor-sea-level.py. "
a['shores'].append({"src":"data/terrain/beachy.png","veg":"sussex","lon0":-0.10,"lat0":50.62,"lon1":0.78,"lat1":50.90,
 "probes":[{"n":"Beachy Head","lon":0.244,"lat":50.738,"land":True},{"n":"Belle Tout, above the Seven Sisters","lon":0.2148,"lat":50.7385,"land":True},
  {"n":"Firle Beacon, on the South Downs","lon":0.11,"lat":50.833,"land":True},{"n":"Pevensey Castle","lon":0.333,"lat":50.819,"land":True},
  {"n":"Fairlight, east of Hastings","lon":0.64,"lat":50.878,"land":True},{"n":"Pevensey Bay","lon":0.36,"lat":50.79,"land":False},
  {"n":"Cuckmere Haven","lon":0.15,"lat":50.758,"land":False},{"n":"the sea off Beachy Head","lon":0.25,"lat":50.70,"land":False},
  {"n":"the Armada's water on 5 August, off Eastbourne","lon":0.3227,"lat":50.7669,"land":False},{"n":"the open Channel","lon":0.4,"lat":50.65,"land":False}],
 "coastCut":{"by":"osm","cutHa":835,"leftHa":3,"r":"r453"},
 "cite":CITE,
 "provenance":"r453: the Sussex coast from Seaford to Fairlight, for the Armada's day of 5 August, when it lay becalmed off Beachy Head and Eastbourne. Until r453 that day was drawn on open sea. "+TREAT+"OpenStreetMap's coastline (ODbL, fetched r453) cut 835 ha of land the raster drew in the sea, most of it along the chalk cliffs, and kept the height within 120 m of the cliffs OSM maps. The ground is present-day: Eastbourne, Bexhill and Hastings stand where in 1588 there were fishing villages and open shore, and Pevensey Levels, grazing marsh by 1588, are drawn as the DEM has them, a metre or two above the sea. The Wealden sandstone cliffs east of Hastings wear the chalk's colour. The patch has no bathymetry and no tidal flats.",
 "wide":{"src":"data/terrain/beachy-wide.png","lon0":-0.35,"lat0":50.35,"lon1":1.00,"lat1":51.20,
  "provenance":WIDE+"It covers 42 km round the anchor of 5 August, from Brighton to Dungeness, and is drawn only outside the fine patch."}})
L['shores']=[
 {"src":"data/terrain/messina.png","veg":"calabria","lon0":15.38,"lat0":37.93,"lon1":15.78,"lat1":38.32,
  "probes":[{"n":"the Peloritani above Messina","lon":15.48,"lat":38.2,"land":True},{"n":"Ganzirri, by Capo Peloro","lon":15.615,"lat":38.262,"land":True},
   {"n":"Scilla","lon":15.716,"lat":38.253,"land":True},{"n":"the hill above Reggio","lon":15.69,"lat":38.11,"land":True},
   {"n":"the foot of Aspromonte","lon":15.75,"lat":38.05,"land":True},{"n":"Messina harbour, inside the sickle","lon":15.56,"lat":38.195,"land":False},
   {"n":"the strait at its narrows","lon":15.63,"lat":38.24,"land":False},{"n":"the strait south of Messina","lon":15.60,"lat":38.10,"land":False},
   {"n":"the fleet's water on 16 September","lon":15.5778,"lat":38.0978,"land":False}],
  "coastCut":{"by":"osm","cutHa":133,"leftHa":94,"r":"r453"},
  "cite":CITE,
  "provenance":"r453: the Strait of Messina, Sicily and Calabria, for the League fleet's departure from Messina on 16 September. Until r453 that day was drawn on open sea. "+TREAT+"OpenStreetMap's coastline (ODbL, fetched r453) cut 133 ha of land the raster drew in the sea and kept the height within 120 m of mapped cliffs; 94 ha of water the raster draws on OSM's land is left as water. Messina's harbour is the natural sickle of sand (the Braccio di San Ranieri), and is drawn as the DEM has it. The ground is present-day: modern Messina and Reggio, both rebuilt after the earthquake of 1908, and the coast roads and quays. The patch has no bathymetry, so the strait, about 80 to 250 m deep in its narrows, is drawn at the bake's floor.",
  "wide":{"src":"data/terrain/messina-wide.png","lon0":15.05,"lat0":37.70,"lon1":16.12,"lat1":38.50,
   "provenance":WIDE+"It covers 42 km round the anchor of 16 September, from Milazzo's bay to the southern foot of Aspromonte, with Etna's northern flank at its south-west corner, and is drawn only outside the fine patch."}},
 {"src":"data/terrain/corfu.png","veg":"corfu","lon0":19.72,"lat0":39.42,"lon1":20.18,"lat1":39.82,
  "probes":[{"n":"the Old Fortress, Corfu","lon":19.928,"lat":39.623,"land":True},{"n":"Pantokrator","lon":19.87,"lat":39.747,"land":True},
   {"n":"Vido, off the harbour","lon":19.926,"lat":39.642,"land":True},{"n":"the Epirus shore opposite","lon":20.12,"lat":39.70,"land":True},
   {"n":"Garitsa bay, south of the fortress","lon":19.925,"lat":39.612,"land":False},{"n":"the Corfu channel","lon":20.0,"lat":39.6,"land":False},
   {"n":"the fleet's water on 27 September","lon":19.944,"lat":39.6,"land":False}],
  "coastCut":{"by":"osm","cutHa":406,"leftHa":4813,"r":"r453"},
  "cite":CITE,
  "provenance":"r453: Corfu town and the channel between Corfu and the Epirus shore, for the League fleet's stay at Corfu from 24 to 29 September. Until r453 that day was drawn on open sea. "+TREAT+"OpenStreetMap's coastline (ODbL, fetched r453) cut 406 ha of land the raster drew in the sea and kept the height within 120 m of mapped cliffs. 4,813 ha of water the raster draws on OSM's land is left as water: the lagoon of Butrint and the Kalamas and Pavla marshes on the mainland, which OSM's coastline encloses as land. The ground is present-day; the Old Fortress's ditch and the New Fortress (begun 1576) are not separate in the raster. The patch has no bathymetry.",
  "wide":{"src":"data/terrain/corfu-wide.png","lon0":19.42,"lat0":39.20,"lon1":20.45,"lat1":40.00,
   "provenance":WIDE+"It covers 42 km round the anchor of 27 September, all of Corfu north of Lefkimmi and the mainland from Butrint to Igoumenitsa and Sivota, and is drawn only outside the fine patch."}}]
open(q,'w').write(json.dumps(d,separators=(',',':'),ensure_ascii=False))
print('ok')
