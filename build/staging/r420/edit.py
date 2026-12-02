import json, re
def rep(path, a, b, n=1):
    s = open(path).read(); c = s.count(a)
    assert c == n, (path, a[:60], c); open(path, 'w').write(s.replace(a, b))

# --- battle.js: a stream record may stand without a height (d.stream), as at Myeongnyang
J = 'web/js/battle.js'
rep(J, """    + (isFinite(d.ck) ? (d.tide && d.tide.s ? ' · ' + d.tide.s[0] + ' ' : ' · tide ') + d.ck + ' kn ' + CARD[Math.round(d.cs / 22.5) % 16] + (d.tide && d.tide.s ? ', derived' : '') : '');""",
"""    + (isFinite(d.ck) ? (ST ? ' · ' + ST[0] + ' ' : ' · tide ') + d.ck + ' kn ' + CARD[Math.round(d.cs / 22.5) % 16] + (ST ? ', derived' : '') : '');""")
rep(J, """  document.getElementById('btWind').innerHTML =""",
"""  /* r420: the day's stream record. Off Calais it rides on the height (tide.s, r415); at Myeongnyang the record is a dated hindcast
     of the stream alone (`stream`, Research/myeongnyang-stream.py), on a patch with no drawn flats to carry a height. */
  const ST = btStreamOf(d);
  document.getElementById('btWind').innerHTML =""")
rep(J, """  document.getElementById('btWind').title = d.tide && d.tide.s ? 'The ' + d.tide.s[0] + ' began at ' + d.tide.s[1] + ' sun time and turns at '
      + d.tide.s[2] + '.""", """  document.getElementById('btWind').title = ST ? 'The ' + ST[0] + ' began at ' + ST[1] + ' sun time and turns at '
      + ST[2] + '.""")
rep(J, "function btShoreElev(lonDeg, latDeg) {", """/* r420: [which stream, the sun time it began, the sun time it turns], or null where the day's stream has no record */
function btStreamOf(d) {
  const s = d && (d.stream || (d.tide && d.tide.s));
  return Array.isArray(s) && s.length === 3 ? s : null;
}
function btShoreElev(lonDeg, latDeg) {""")
rep(J, "window.SHIPS_BT = { btRides,", "window.SHIPS_BT = { btStreamOf, btRides,")

# --- audit: a day's stream with no record is a number entered by hand
A = 'Research/audit-hulls.js'
rep(A, """              if (tidal.some(d => d.tide.s) && !b.streamProvenance) say(bid, 'A-STREAM a stream with no provenance', 'streamProvenance');""",
"""              /* r420: every day that drifts the hulls (ck) carries the record its rate came from: a height model's stream (tide.s) or
                 a dated hindcast of the stream alone (stream). Until r420 Myeongnyang's five battle-day streams were typed in, 2 to 4
                 kn, with nothing behind them, and the card called the strait's stream one that reverses every three hours. */
              const SOf = SHIPS_BT.btStreamOf || (d => d.stream || (d.tide && d.tide.s));
              for (const d of (b.campaign || []))
                if (isFinite(d.ck) && !SOf(d)) say(bid, 'A-STREAM a stream entered by hand', `${d.d}: ck ${d.ck}, cs ${d.cs}, no stream record`);
                else if (d.stream && !(Array.isArray(d.stream) && d.stream.length === 3 && isFinite(d.ck) && isFinite(d.cs) && d.ck >= 0 && d.ck < 6))
                  say(bid, 'A-STREAM a malformed stream', `${d.d}: stream ${JSON.stringify(d.stream)}, ck ${d.ck}, cs ${d.cs}`);
              if ((b.campaign || []).some(d => SOf(d)) && !b.streamProvenance) say(bid, 'A-STREAM a stream with no provenance', 'streamProvenance');
              if (SHIPS_BT.btSetDay && !/btStreamOf\\(d\\)/.test(String(SHIPS_BT.btSetDay)))
                say(bid, 'A-STREAM a stream record the header cannot read', 'btSetDay must read the day\\'s stream through btStreamOf');""")
print('ok')
