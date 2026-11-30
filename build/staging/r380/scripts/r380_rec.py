import sys, json, re
p = sys.argv[1]
L = open(p, encoding='utf-8').read().split('\n')
i0 = next(i for i, l in enumerate(L) if '"id": "ship-of-the-line"' in l)
i1 = next(i for i in range(i0 + 1, len(L)) if re.match(r'^      "id": ', L[i]))
def line(key):
    c = [i for i in range(i0, i1) if re.match(r'^        "%s": \{.*' % key, L[i])]
    assert len(c) == 1, (key, c)
    return c[0]
def edit(key, fn):
    """replace the object value of "key" wherever it starts in this record's lines (a line may hold several keys)"""
    c = [i for i in range(i0, i1) if ('"%s": {' % key) in L[i] and (L[i].startswith('        "%s": {' % key) or '"hawse": {' in L[i])]
    assert len(c) == 1, (key, c)
    i = c[0]; k = L[i].index('"%s": {' % key) + len('"%s": ' % key)
    o, n = json.JSONDecoder().raw_decode(L[i][k:])
    fn(o)
    L[i] = L[i][:k] + json.dumps(o, ensure_ascii=False) + L[i][k + n:]
FT = 0.3048
# freeboard: the sheer at u 0.5 on Steel's waterline
c = [i for i in range(i0, i1) if L[i] == '        "freeboard": 5.4,']; assert len(c) == 1
L[c[0]] = '        "freeboard": 5.345,'
# the deck 6 ft 9 in under the top of the side (Folio XXXII row H)
c = [i for i in range(i0, i1) if L[i].strip().startswith('"belowSheerM": 1.5')]; assert len(c) == 1
L[c[0]] = L[c[0]].replace('1.5', '2.057')
c = [i for i in range(i0, i1) if L[i].strip().startswith('"provenance": "DERIVED, r342')]; assert len(c) == 1
pv = json.loads(L[c[0]].strip().rstrip(',').split(':', 1)[1])
pv = ("RECORDED, r380: Steel (1805), Folio XXXII row H, the 74's column (leaf 550): the waist 6 ft 9 in (2.057 m) deep from the upper side of the plank at the lowest place. "
      "The deck's own level is Steel's, on his waterline (sheerTable.waterlineOverRabbetFt): 3.33 m over the water at the side in midships. r342 had derived 1.5 m from Eckersberg's Asow, as follows; "
      "its ports were placed as fractions of a freeboard that r380 found the plate does not give (paintBands.provenance). The wood's species is not read. r342: ") + pv
L[c[0]] = '          "provenance": ' + json.dumps(pv, ensure_ascii=False) + (',' if L[c[0]].rstrip().endswith(',') else '')
# paint bands, in Asow's own metres
a = next(i for i in range(i0, i1) if L[i] == '        "paintBands": {')
b = next(i for i in range(a, i1) if L[i] in ('        },', '        }'))
o = json.loads('{' + '\n'.join(L[a:b]).split('{', 1)[1] + '}')
assert [x[1:] for x in o['bands']] == [[0.0, 0.34], [0.34, 0.61], [0.61, 0.78], [0.78, 1.0]]
TOP = 4.95
o['bandTopM'] = TOP
o['bands'] = [['black', 0.0, 0.315], ['ochre', 0.315, 0.565], ['black', 0.565, 0.722], ['ochre', 0.722, 0.926], ['black', 0.926, 1.0]]
o['provenance'] += (" r380: THE TOP OF THE UPPER OCHRE BAND IS TAKEN AT ASOW'S OWN HEIGHT, 4.95 m over the water (the plate reads 4.8-5.1 m), and no longer at the record's freeboard. "
  "The fractions above are the plate's, multiplied by 4.95/5.345, with the black rail cap over them. CHECK, on Steel's waterline: his upper ports stand from 3.90 m (the deck plus 2 ft 0 in) to 4.71 m, "
  "and the plate's upper ochre band then runs from 3.86 to 4.95 m; his lower sills stand at 1.83 m (6 ft 0 in), and the lower band runs from 1.68 to 3.02 m. With the band's top at the freeboard (5.4 m) "
  "the same ports' sills would have stood 0.3 m down in the black between the bands.")
L[a:b+1] = ['        "paintBands": ' + json.dumps(o, ensure_ascii=False) + (',' if L[b].endswith(',') else '')]
i1 -= (b - a)
def tab(T):
    T['waterlineOverRabbetFt'] = [18, 4]
    T.pop('levelAtU', None)
    T['sheerRailOverRabbetFt'] = {'afore': [38, 0], 'midships': [35, 4], 'abaft': [41, 3]}
    T['driftsFt'] = {'driftRailForward': [1, 9], 'driftRailAft': [2, 4], 'mainDrift': [1, 9], 'fifeRailAft': [1, 6],
                     'planksheerForward': [0, 9], 'planksheerAft': [2, 6], 'planksheerThick': [0, 3]}
    T['provenance'] = T['provenance'].replace("and sets the model's sheer parallel to it, keeping the sheer at u 0.5 at the record's freeboard (5.4 m).",
      "and sets the model's sheer parallel to it.") + (" r380: the LEVEL is Steel's (waterlineOverRabbetFt, derived in levelProvenance), so the upper deck at the side stands 3.33 m over the water at dead-flat. "
      "RAILS AND DRIFTS, Folio LV (leaf 595; build/staging/r380/dl/leaf595.jpg, 3013 px, crop l595-rails.png): the upper edge of the sheer rail, 'to sheer agreeable to the top timber line', 38 ft 0 in afore, 35 ft 4 in midship and 41 ft 3 in abaft over the rabbet (rows L-N); "
      "the drift rail 1 ft 9 in forward and 2 ft 4 in aft over it (Q, R); the main drift 1 ft 9 in (S); the fife rail 1 ft 6 in over the drift rail aft (T); the underside of the planksheer 0 ft 9 in forward and 2 ft 6 in aft over the drift rail or fife rail (U); the planksheer 3 in (Folio LVI row P).")
    T['levelProvenance'] = T['levelProvenance'].replace("The LEVEL is the model's, not Steel's. The model's upper deck at u 0.5 (3.90 m over the load waterline) comes from Eckersberg's Asow (r342; see deck.provenance). Steel's tables give their own level,",
      "The LEVEL is Steel's (r380). Until r380 the model's upper deck at u 0.5 stood at 3.90 m, from Eckersberg's Asow (r342). Steel's tables give their own level,")
    assert "The LEVEL is Steel's (r380)" in T['levelProvenance']
    T['contested'] = ("SHEER LINE: Steel's sheer rail is not parallel to his decks. On his waterline it stands 19 ft 8 in (5.99 m) afore, 17 ft 0 in (5.18 m) midship and 22 ft 11 in (6.99 m) abaft, and the model's sheer, parallel to the deck 6 ft 9 in over it, "
      "stands 6.00, 5.39 and 6.00 m: 0.2 m high midship and 1.0 m low at the after perpendicular. The model's side above the sheer is the islands' wall, whose tops are Steel's (islands.list[].poop), so the shape of the ship is his; the line where the shell ends and the wall begins, and the paint that rides it, are not. "
      "STEM: Steel's stem head is 35 ft 9 in over the rabbet, 17 ft 5 in (5.31 m) over his waterline; the model's head of the bow stands at the sheer at u 0. "
      "LOWER TIER: his lower sills stand 1.83 m over the water; the model's lower tier is a class row in its ochre band, about 2.0 m.")
edit('sheerTable', tab)
def qg(Q):
    Q['registerOn'] = 'waterline'
    Q['heightsFt']['taffrailDepth'] = [3, 4]
    Q['quarterDeckRoundUpM'] = 0.216
    Q['provenance'] = Q['provenance'].replace("The heights are registered on the model by the taffrail's top (the island's top at the stern); the balcony's deck then falls at the model's upper deck.",
      "r380: the heights are laid off from Steel's load waterline, 18 ft 4 in over the rabbet (sheerTable.levelProvenance). The taffrail's top then stands 9.80 m over the water and the balcony's deck (42 ft 6 in less 3 ft 4 in) at 6.35 m, the quarterdeck's plank at the middle line: the model's quarterdeck at the stern plus Steel's 8 1/2 in round-up. "
      "r357 had hung them from the island's top at the stern, 1.5 m too low, and took the upper deck for the balcony's. STOREYS, Book II (djvu lines 15935-15980): the lower gallery stands between the lower rim, at the second counter, and the middle stool, which 'answers to the footspace rail' of the balcony on the end of the quarterdeck; the upper gallery's rim rail ranges 'aft to the balcony breast-rail', and the finishing runs up to the top of the side. "
      "So the lower storey stands from the upper counter (34 ft 3 in) to the quarterdeck, and the upper from the quarterdeck to the roundhouse, its lights on the breastrail's line. The taffarel is 3 ft 4 in deep (row G).")
    assert 'r380' in Q['provenance']
    Q['contestedProvenance'] = ("MEASURED, r357, on the built hull: Steel gives the breadth of the stern at the height of the top timber line as 25 ft 0 in (7.62 m); the model's stern at the sheer is 8.50 m across (half-breadth 4.25 m at u 1). The stern's breadth was not changed. "
      "r380: the upper lights' sills stand 5 mm under the breastrail's 3 ft 4 in, which leaves 0.12 m between their heads and the roundhouse's deck. Steel draws three lights to a gallery with munions about twelve inches broad; the model fits as many as the rim holds at 0.25 m. The balcony itself (3 ft 3 in aft of the counter timber) is not drawn.")
edit('quarterGallery', qg)
def isl(I):
    fc = next(x for x in I['list'] if x['name'] == 'Forecastle'); qd = next(x for x in I['list'] if x['name'] == 'Quarterdeck')
    fc['overSheerM'] = [1.146, 1.146]
    qd['overSheerM'] = [1.50, 1.55]
    qd['what'] = 'Quarterdeck: a deck over the after part of the ship, 2.2 m over the upper deck, behind a 1.4 m barricade. Its after half runs on under the roundhouse'
    qd['ports']['contested'] = "Steel's planksheer along the quarterdeck stands 3 ft 4 in (1.02 m) over the sheer rail; the model's barricade is carried to the ports' heads, 1.50 m over its sheer."
    qd['poop'] = {'name': 'Roundhouse',
      'what': 'Roundhouse: a deck over the after half of the quarterdeck, 2.05 m over it, with the cabins under it. It runs 15.5 m forward from the stern (Steel, 1805)',
      'lengthM': 15.545, 'overDeckM': [2.045, 2.096], 'overSheerM': [2.247, 3.06], 'roundUpM': 0.229, 'plankM': 0.0635, 'breastBeamM': [0.305, 0.254], 'railM': 0.914,
      'provenance': ("RECORDED, r380. Steel, Elements and Practice of Naval Architecture (1805; 1822 edition, archive.org elementspractice00stee), the 74-gun column. Folio XLII (leaf 570): height from the upper side of the quarterdeck's plank to the upper side of the roundhouse's beam at the middle line, 6 ft 6 in afore and 6 ft 8 in abaft. "
        "Folio XLIV (leaf 573; build/staging/r380/dl/leaf573.jpg, crop l573-roundhouse.png): length from the aftside of the stern timber to the foreside of the foremost beam 51 ft 0 in (row X); beams to round up 9 in (Y); plank 2 1/2 in (Z); the breast beam sided 1 ft 0 in and 10 in deep (I, K). Each deck height is the beam's plus the plank. "
        "THE TOP OF THE SIDE (overSheerM), Folio LV (leaf 595, crop l595-rails.png): the drift rail aft 2 ft 4 in over the sheer rail, the fife rail 1 ft 6 in over it, the planksheer's underside 2 ft 6 in over that, and the planksheer 3 in: 6 ft 7 in over the sheer rail. "
        "CHECK: Book II (djvu line 15708) says the line of the top of the side 'shall touch the round-house deck at the side, at the fore part', with the planksheer over it. At the roundhouse's fore end (128 ft abaft the foremost perpendicular) Steel's roundhouse deck at the side stands 6 ft 4 in over his sheer rail, and 3 in of planksheer makes 6 ft 7 in. The two routes agree to the inch. "
        "overSheerM is that line less the model's own sheer, which is parallel to the deck (sheerTable.contested): 2.247 m at the fore end and 3.06 m at the stern, 9.1 m over the water. Eckersberg's Asow reads the quarter's barricade 2.2 m over the waist rail. "
        "CLASS: the bulkhead's two doors, its set-back of 0.5 m from the beam, and the breast rail's height, taken from the quarterdeck's 3 ft 0 in (Folio XLIV row A). NOT DRAWN: Steel's eight or six carronade ports, 3 ft 2 in by 2 ft 9 in (the folio gives their number, 'eight or six', and not their stations; their depth exceeds the side's height over the deck at the fore end), the cabins behind the bulkhead, the ladders, and the hance, 2 ft 0 in afore the foremost beam (Folio LVI).")}
    P = I['provenance']
    a = "Each top follows the sheer (overSheerM):"
    assert P.count(a) == 1
    P = P.replace(a, "HEIGHTS ON STEEL'S WATERLINE (r380): the upper deck came down 0.57 m and the waist rail 0.05 m, so each raised deck now stands 0.03-0.10 m over the waist rail, as Bellona lays them. The forecastle's barricade is still 1.12 m over its deck, 1.15 m over the rail (Asow reads about 1.3 m; Steel's planksheer, Folio LV, is 2 ft 9 in, 0.84 m, over the sheer rail, with timber-heads over it, so this height is contested). "
      "The quarterdeck's is carried to its ports' heads (1.32 m) and a 3 in planksheer, 1.40 m over its deck; Asow's 2.2 m over the waist rail is at the quarter, where Steel's roundhouse side stands 2.0 m over the sheer rail. What follows is r343's and r358's account of the older heights. " + a)
    P = P.replace("the poop over the after part of the quarterdeck (Bellona shows one from about u 0.63; Asow hides it; Steel gives its height, Folio XLII), and", "and").replace("the gangways along each side of the waist joining the two decks (both plates show them), and", "the gangways along each side of the waist joining the two decks (both plates show them), and")
    b = "The same table gives the depth of the waist from the upper side of the plank at the lowest place as 6 ft 9 in (2.06 m); the model's waist is 1.5 m deep (deck.belowSheerM), from Asow's ports. That is not reconciled here."
    assert P.count(b) == 1
    I['provenance'] = P.replace(b, "The same table gives the depth of the waist as 6 ft 9 in (2.06 m), which is deck.belowSheerM from r380. Bellona shows the poop from about u 0.63; Steel's length puts the roundhouse's fore end at about u 0.73.")
edit('islands', isl)
open(p, 'w', encoding='utf-8').write('\n'.join(L))
json.load(open(p)); print('ok')
