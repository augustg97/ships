#!/usr/bin/env python3
"""r446: each Armada fleet's formation says where it comes from (formProvenance), and the range chip's tooltip shows it."""
import json, sys, collections
W = sys.argv[1]                       # the web/ dir to edit
bp = W + '/data/battles.json'
raw = open(bp, encoding='utf-8').read()
B = json.loads(raw, object_pairs_hook=collections.OrderedDict)
L = B['battles'] if isinstance(B, dict) and 'battles' in B else B
A = [x for x in L if x['id'] == 'armada'][0]
F = {f['id']: f for f in A['fleets']}
F['carrack']['formProvenance'] = (
  "The crescent is drawn 520 m from horn to horn and 230 m deep, to fit the frame. No source read gives its width. "
  "Its shape and its order are Sir William Wynter's, who charged it off Gravelines on 8 August: “They went into a proportion "
  "of a half moon. Their admiral and vice-admiral, they went in the midst, and the greatest number of them; and there went on "
  "each side, in the wings, their galleasses, armados of Portugal, and other good ships, in the whole to the number of sixteen "
  "in a wing” (Wynter to Walsyngham, 1 August Old Style; Laughton, State Papers relating to the Defeat of the Spanish Armada, "
  "vol. 2, p. 10). Laughton reads Adams' charts, engraved by Pine, as \u201ca deep crescent, with the convexity in front, the concavity towards the English\u201d "
  "(vol. 2, p. 356, note), and the model draws its middle forward. Its ships sailed close enough to foul one another: "
  "when Wynter charged the starboard wing, “by making of haste to run into the body of their fleet, four of them did entangle "
  "themselves one aboard the other” (vol. 2, p. 10). In the model, neighbours stand 25 m apart, centre to centre, across the "
  "middle of the crescent and up to 45 m apart at the horns, and the nearest two have 6 m of water between them. A ship that "
  "the banks or another hull move keeps 4 to 6 m from her neighbours.")
F['queens-galleon']['formProvenance'] = (
  "Four rows, 420 m across the front and 70 m apart, drawn to fit the frame. Howard's Relation gives the fleet four squadrons "
  "from 24 July Old Style (3 August): “This day the Lord Admiral divided his fleet into four squadrons, whereof he appointed "
  "the first to attend himself; the second his Lordship committed to the charge of Sir Francis Drake; the third to Sir John "
  "Hawkyns, and the fourth to Sir Martin Frobiser” (Laughton, vol. 1, p. 13). No source read gives the squadrons' order or "
  "spacing at sea, and the four rows are not the four squadrons. Ships in a row stand at least 49 m apart, centre to centre. "
  "On 8 August off Gravelines the banks move six English ships 26 to 136 m off their stations, and three pairs of them stand with 3 to 4 m of water between them.")
s = json.dumps(B, ensure_ascii=False, separators=(',', ':'))
open(bp, 'w', encoding='utf-8').write(s + ('\n' if raw.endswith('\n') else ''))
# the chip
jp = W + '/js/battle.js'; js = open(jp, encoding='utf-8').read()
a = "  if (typeof APP !== 'undefined' && APP.loadProvenance) APP.loadProvenance().then(() => { if (BT.curDay === d) chip(); });"
assert js.count(a) == 1, 'anchor'
b = ("  /* r446: the range chip says how each fleet's formation was drawn (formProvenance, in provenance.json on the published site):\n"
     "     the fronts and depths are drawn to fit the frame, and the record gives the shape and the order, not the width. */\n"
     "  const formTip = () => { document.getElementById('btRange').title = BT.spec.fleets.filter(F => F.formProvenance)\n"
     "    .map(F => F.name + ': ' + F.formProvenance).join('\\n\\n'); };\n"
     "  formTip();\n"
     "  if (typeof APP !== 'undefined' && APP.loadProvenance) APP.loadProvenance().then(() => { if (BT.curDay === d) { chip(); formTip(); } });")
open(jp, 'w', encoding='utf-8').write(js.replace(a, b))
print('ok')
