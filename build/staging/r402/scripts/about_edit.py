import json
t=json.load(open('/Users/augustgweon/Ships/build/staging/r402/head/about.json'))['html']
def rep(a,b):
    global t; assert t.count(a)==1,(t.count(a),a); t=t.replace(a,b)
rep('''The ocean is not the empty space between continents. It is a machine — a standing
structure of wind belts, currents, ice and distance that is very nearly the same today as it was
in 1500 — and the history of seafaring is the record of people learning to read that machine and
building hulls that could exploit it.''','''This app shows ships from the dugout to the container ship, the passages they made, and
the wind, water and ice they made them in. The wind belts of 1500 were very nearly those of today, so
passages of every period are computed on one set of monthly wind fields.''')
rep('''from monthly satellite chlorophyll and sea-surface temperature; the state of the surface
comes from a monthly wind climatology; the ice margin is measured, not a latitude threshold.''','''from monthly satellite chlorophyll and sea-surface temperature; the state of the surface
comes from a monthly wind climatology; the ice margin is the measured one. Close to, the land has the
cover its climate would grow: forest, scrub, grass, desert, tundra or snow, from the rain and the
temperatures of the place and the height of the ground.''')
rep('The sea floor is GEBCO 2026 at about 2.4 km','The sea floor is GEBCO 2026, drawn at 4.9 km')
rep('''<li><b>Longitude was not''','''<li><b>The land's cover is computed from climate.</b> It has no fields, towns, roads or felling in
it, and the climate is that of 1961–1990 in every period. Between the elevation samples, which are
4.9 km apart, the ridges are invented and the coastline is a smooth curve through the samples.</li>
<li><b>Longitude was not''')
rep('''That is a cartographic
choice, and this is it being disclosed.''','''That is a choice made so
that the sea floor can be seen.''')
rep('''The claim in the first paragraph is falsifiable, so here is it being tested. The engine''','''The engine''')
rep('''The magnitude is optimistic and the reasons are enumerable. That is a result rather than a
failure, and it is the number the next round has to move.''','''The times are too short, for the reasons listed above.''')
rep('''The project's own scoring target did not survive contact with the sources, and the correction
is on the record rather than quietly removed.''','''The passage time this model was first scored against was wrong. This is the correction.''')
rep('Worse for the original framing, Solar','Solar')
rep('''So the model now has a <i>harder</i> test than the one it was given: it must reproduce''','''The model is now scored on both findings: it must reproduce''')
rep('''This is not
pedantry: the Armada''','''The
two can differ by days: the Armada''')
rep('''the name in use at the displayed date with the modern name beside it, because on a map of empire
whose names are used is itself a claim.''','''the name in use at the displayed date with the modern name beside it.''')
rep('''is the honest figure''','''is the figure to use''')
rep('''<b>Sea level</b> Spratt''','''<b>Climate of the land</b> CRU CL 2.0, New, Lister, Hulme and Makin (2002), Climatic Research Unit,
University of East Anglia (Open Database Licence; the derived field is
<code>fields/climate.png</code>, under the same licence).
<b>Sea level</b> Spratt''')
json.dump({'html':t},open('/Users/augustgweon/Ships/web/data/about.json','w'),ensure_ascii=False)
