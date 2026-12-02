p='Research/audit-hulls.js'; s=open(p).read()
anchor="""              /* r427 A-ANCHORLIE: a ship at anchor lies head to the pull of the stream and the wind at her own berth (btRides of the"""
assert s.count(anchor)==1
new="""              /* r428 A-DAYPOINT: a day's point (lon, lat) is the middle of its first fleet. It is the origin the other fleet is laid from
                 (BT.sep), the point the camera orbits, the water the header's stream and the sea's fetch are read at. Where btFleetFits
                 slides or closes that fleet's front onto its water, the front's middle must stay within 25 m of the point. Until r428
                 the Korean line at Myeongnyang stood 228 m south-west of its point, and the header gave 2.6 kn toward 341 degrees where
                 the line's middle rides 2.2 kn toward 317; seven days in three battles stood 30-318 m off their points.
                 r428 A-STREAMBOX: a battle with a stream field names where the field's box stands (streamBox), and the open day's box is
                 centred there to a metre, so moving a day's point does not move the water. */
              if (B.spec && B.spec.id === b.id && B.ships && B.ships.length) {
                const day = b.campaign[B.day], F = (B.fits || {})[0], K = B.ships.filter(s => s.fl === 0);
                if (F && K.length) {
                  const u = K.reduce((a, s) => a + F.f(s.sx) - s.sx, 0) / K.length;
                  if (Math.abs(u) > 25) say(bid, 'A-DAYPOINT a day\\'s point off its own line', `${day.d}: the ${b.fleets[0].name}'s front is fitted ${u.toFixed(0)} m along its line from the day's point (${day.lon}, ${day.lat})`);
                  window.__DAYPOINT = { day: day.d, off: +u.toFixed(1) };
                } else window.__DAYPOINT = { day: day.d, off: 0 };
                if (b.streamSections && B.strm) {
                  const SB = b.streamBox, R = 6371000;
                  if (!SB || !isFinite(SB.lon) || !isFinite(SB.lat)) say(bid, 'A-STREAMBOX a stream field with no place for its box', 'streamBox {lon, lat} missing');
                  else {
                    const bx = -(SB.lon - day.lon) * Math.PI / 180 * R * Math.cos(SB.lat * Math.PI / 180), bz = (SB.lat - day.lat) * Math.PI / 180 * R;
                    const S = B.strm, cx = S.x0 + S.N * S.cell / 2, cz = (S.z0 === undefined ? S.x0 : S.z0) + S.N * S.cell / 2, e = Math.hypot(cx - bx, cz - bz);
                    if (e > 1) say(bid, 'A-STREAMBOX the stream field\\'s box off its place', `${day.d}: the box is centred ${e.toFixed(0)} m from streamBox`);
                    window.__STREAMBOX = { day: day.d, off: +e.toFixed(2) };
                  }
                }
              }
"""
s=s.replace(anchor,new+anchor)
open(p,'w').write(s); print('ok')
