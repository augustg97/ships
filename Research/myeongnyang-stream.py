#!/usr/bin/env python3
"""r420: the tidal stream at Myeongnyang on 26 October 1597, from the Korea Hydrographic and Oceanographic Agency's hindcast.

Until r420 each battle-day's stream at Myeongnyang (`ck`, `cs`) was entered by hand, with no source: 2, 3.5, 2, 1 and 4 knots.

THE SOURCE. Byun Do-seong et al. of the KHOA (국립해양조사원) measured the stream at the neck of Uldolmok for six months from
November 2009 with a horizontal acoustic Doppler current profiler, and hindcast the battle day (lunar 9/16, 26 October 1597
Gregorian) by harmonic analysis: The Sea (바다), November 2010; and Byun, Lee Min-woong and Lee Hojeong, "A Revisit to the
Myungryang Naval Battle through Hindcasting Tidal Currents and Tides", J. Korea Inst. Military Sci. Tech. 14 (2), 2011,
pp. 189-197. The agency's release (Yonhap, 21 October 2010) gives the day's five events:
    06:30  slack; the flood begins, setting north-west
    10:10  the flood at its strongest, 4.0 m/s
    12:21  the flood turns to the ebb, setting south-east
    14:40  the ebb at its strongest, 2.7 m/s
    18:56  slack; the flood begins again
It was a spring tide, the day after the full moon.

THREE CONVERSIONS, each an inference:
  1. The clock. The agency publishes its predictions in Korean Standard Time (UTC+9, the 135th meridian). The release does
     not say which clock the hindcast uses; KST is assumed. Uldolmok lies at 126.30 E, so local mean time is 34.8 min behind
     KST, and on 26 October the true sun runs 16.0 min ahead of mean time (the equation of time). Sun time = KST - 18.8 min.
     The diary has the turn "about midday"; the converted turn falls at 12:02.
  2. The water. The hindcast is for the neck, 335 m wide on the battle's shore raster. The fleets fought in the basin north of
     it, 920 m wide at the fight's water (126.296 E, 34.582 N), measured across the stream (bearing 50 to 230 degrees) to drawn
     land on both sides (build/staging/r420/xsec.py). The strait is the only way in or out of the basin, so the same water
     passes both sections, and the rate in the basin is the neck's times 335 / 920 = 0.36. That assumes the two sections are
     equally deep, which the raster cannot test: its depths at the neck are a third of the charted ones.
  3. Between the five events the rate follows a quarter sine, up from nought at slack to the maximum and down again, as r415's
     Channel streams do.
The sets are the strait's axis: the flood toward 320 degrees (north-west), the ebb toward 140 (south-east).

r426: each day carries the NECK's rate as well, `cn` in knots: the hindcast's rate at the hour, with no conversion of width. The app
scales its stream field so that the field runs at `cn` where the hindcast was measured (the battle's `streamAt`), and reads the
basin's rate at the anchor off the field. `ck` stays the width-ratio derivation (2. above): it is what the day's stream is drawn at
before the shore raster has loaded and the field can be solved.

  python3 Research/myeongnyang-stream.py web/data/battles.json            prints each day's stream
  python3 Research/myeongnyang-stream.py web/data/battles.json --write    writes stream, ck, cs and cn into each battle day
"""
import json, math, sys

R = math.pi / 180
KST_TO_SUN_MIN = -18.8          # 126.30 E: -34.8 min to local mean time; +16.0 min, the equation of time on 26 October
NECK_TO_BASIN = 335 / 920       # the neck's width over the fight's water's, on myeongnyang.png
MS_TO_KN = 3600 / 1852
# KHOA's events, KST hours; the strongest rates in m/s at the neck
EVENTS = [(6 + 30 / 60, 'slack'), (10 + 10 / 60, 'flood max'), (12 + 21 / 60, 'turn'), (14 + 40 / 60, 'ebb max'), (18 + 56 / 60, 'slack')]
FLOOD_MS, EBB_MS = 4.0, 2.7
FLOOD_TO, EBB_TO = 320, 140
LAT, DECL = 34.58, -12.4        # declination of the sun on 26 October (Gregorian)


def sun(h_kst):
    return h_kst + KST_TO_SUN_MIN / 60


def hm(h):
    h %= 24
    return '%02d:%02d' % (int(h), round((h - int(h)) * 60) % 60)


def sunrise():
    """True solar time of sunrise, the upper limb with refraction (-0.833 degrees), as btSunOf takes 'rise'."""
    c = (math.sin(-0.833 * R) - math.sin(LAT * R) * math.sin(DECL * R)) / (math.cos(LAT * R) * math.cos(DECL * R))
    return 12 - math.acos(c) / R / 15


def stream_at(h):
    """[which stream, sun time it began, sun time it turns], knots in the basin, set (degrees toward), at sun hour h."""
    t = [sun(e[0]) for e in EVENTS]
    if t[0] <= h < t[2]:
        name, a, m, b, peak, to = 'flood', t[0], t[1], t[2], FLOOD_MS, FLOOD_TO
    elif t[2] <= h < t[4]:
        name, a, m, b, peak, to = 'ebb', t[2], t[3], t[4], EBB_MS, EBB_TO
    else:
        return None
    f = math.sin(math.pi / 2 * ((h - a) / (m - a) if h < m else (b - h) / (b - m)))
    return [name, hm(a), hm(b)], round(peak * MS_TO_KN * NECK_TO_BASIN * f, 1), to, round(peak * MS_TO_KN * f, 2)


def main():
    path = sys.argv[1]
    D = json.load(open(path))
    bs = D if isinstance(D, list) else D['battles']
    b = next(x for x in bs if x['id'] == 'myeongnyang')
    for d in b['campaign']:
        s = d.get('sun') or {}
        if s.get('md') != [10, 26] or s.get('kind') == 'fallback':
            continue
        h = sunrise() if s.get('at') == 'rise' else (None if s.get('at') else s.get('h'))
        r = stream_at(h) if h is not None else None
        print('%-22s %-6s %s' % (d['d'], hm(h) if h is not None else '-', r))
        if r and '--write' in sys.argv:
            d['stream'], d['ck'], d['cs'], d['cn'] = r
    print('neck: flood %.1f kn, ebb %.1f kn; basin: flood %.1f kn, ebb %.1f kn; turn %s sun time'
          % (FLOOD_MS * MS_TO_KN, EBB_MS * MS_TO_KN, FLOOD_MS * MS_TO_KN * NECK_TO_BASIN, EBB_MS * MS_TO_KN * NECK_TO_BASIN, hm(sun(EVENTS[2][0]))))
    if '--write' in sys.argv:
        open(path, 'w').write(json.dumps(D, ensure_ascii=False, separators=(',', ':')))


if __name__ == '__main__':
    main()
