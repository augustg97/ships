#!/usr/bin/env python3
"""r413: the height of the tide at a campaign day's hour, from the port's establishment and its spring and neap levels.

The Action draws the intertidal ground since r413 (osm-coast-cut.py --flats), and the sea in it stood at mean sea level on
every day. This gives each day on a tidal shore patch the height of the water at that day's hour.

THE MODEL. Two constituents, the principal lunar (M2) and principal solar (S2) semidiurnal tides:
    h(t) = M2 cos(2 (Hm - 14.492 Et)) + S2 cos(2 (Hs - 15 Et))      (degrees; Hm, Hs the moon's and sun's hour angles)
  * The amplitudes come from the spring and neap ranges: M2 + S2 = (MHWS - MLWS) / 2, M2 - S2 = (MHWN - MLWN) / 2.
  * The phases come from the establishment of the port, Et: SHOM defines it as the hour of high water, in true solar time, on
    a day of new or full moon whose transit falls at true noon (RAM 2019, 2.3.1). On that day both constituents peak Et hours
    after noon, which fixes both phases above.
  * The moon's hour angle is the sun's plus the sun's right ascension less the moon's. The moon is placed by the main terms of
    Meeus, Astronomical Algorithms, ch. 47 (six terms in longitude, one in latitude: about 0.3 degrees, a minute of transit);
    the sun by ch. 25's low-precision series. Delta-T in 1588 is about two minutes and is ignored.
  * r414: the age of the tide, A. SHOM (RAM 2019, 2.3.2) defines it as the delay between syzygy and the spring tide that
    follows, and its chart (2.3.2.A) puts the whole Strait of Dover east of the 50-hour line: A = 51 h, read off the chart to
    about an hour. Springs come when M2 and S2 are in phase, so S2's phase lags M2's by A (30 - 28.984) degrees, 51.8 degrees.
    Both phases are then set so that the sum of the two still peaks Et hours after noon on the day of syzygy, which is what
    the establishment records. Until r414 both peaked together on that day, so springs fell on the full moon itself.
What it leaves out: the diurnal
constituents, the shallow-water tides that make the Flemish flood shorter than its ebb, and every change to the coast since the
period. The levels are today's. The hour itself comes from the record, and the record's hours are rounded, often to the hour.

  python3 Research/tide-establishment.py web/data/battles.json            prints each day's tide
  python3 Research/tide-establishment.py web/data/battles.json --write    writes `tide` into each day it applies to

r415: THE TIDAL STREAM. Each port carries its stream as the sailing directions give it: NGA Pub. 191, Sailing Directions
(Enroute) English Channel, 16th ed. (2010), §6.21 (Calais), §6.24 (Dunkerque) and §6.26 (Gravelines). They give the stream's
set each way, the hours (from the port's own high water) at which each stream begins or runs hardest, and its rate at springs.
  * Between those hours the rate follows a quarter sine: from nought where a stream begins to its maximum, and down again to
    nought where the other begins. An hour the text does not give is put halfway between its neighbours.
  * The rate scales with the day's range against the port's mean spring range, which is how a spring rate is carried to
    another day (Admiralty practice; the Calais text gives no neap rate).
  * The hour is counted from the high water the height model above gives on that day, so the stream and the height share
    one clock and cannot disagree about which way the water is going.
The day gets `cs` (the set, degrees toward) and `ck` (knots), which the Action already drifts every hull by (r158), and
`tide.s` = [which stream, the sun time it began, the sun time it turns].
"""
import json, math, sys

# SHOM, Références Altimétriques Maritimes, 2019 edition, 3.1.2 and 3.2.2 (Tableaux de données): the establishment (hours)
# and PMVE, PMME, NM, BMME, BMVE in metres above chart datum.
PORTS = {
    'Calais':     dict(lon=1.867, lat=50.967, et=11.76, pmve=7.30, pmme=6.05, nm=4.03, bmme=2.05, bmve=0.80),
    'Gravelines': dict(lon=2.100, lat=51.017, et=11.94, pmve=6.50, pmme=5.35, nm=3.49, bmme=1.60, bmve=0.65),
    'Dunkerque':  dict(lon=2.367, lat=51.050, et=12.16, pmve=6.05, pmme=5.00, nm=3.24, bmme=1.50, bmve=0.60),
}
# The shore patches a tide is drawn for: the patch whose intertidal ground is drawn (--flats), by battle.
# SHOM RAM 2019, 2.3.2.A: the age of the semidiurnal tide in hours, the same for the three ports (all east of the 50 h line)
AGE_H = 51.0
PATCH = {'armada': (1.55, 50.85, 2.55, 51.15)}
R = math.pi / 180
# r415: NGA Pub. 191 (2010). fb/eb the hours from local high water at which the flood (ENE or E-going) and ebb begin, fm/em the
# hours at which each runs hardest, fk/ek the spring rates in knots, fs/es the sets (degrees toward). None = not given.
STREAMS = {
    # §6.21, 0.5 mile NW of the jetty heads: flood ENE from HW -2 h 45 min, ebb WSW from HW +3 h 30 min; 3 kn and 2 kn at springs
    'Calais':     dict(fs=67.5, es=247.5, fb=-2.75, fm=None, eb=3.5, em=None, fk=3.0, ek=2.0, src='§6.21'),
    # §6.26: the E flood runs hardest about local HW, the W ebb about 5 h before it; 1.7 to 2.2 kn off Gravelines
    'Gravelines': dict(fs=90.0, es=270.0, fb=None, fm=0.0, eb=None, em=-5.0, fk=2.0, ek=2.0, src='§6.26'),
    # §6.24, 0.5 mile off the jetties: flood ENE from HW -2 h 30 min, hardest 10 min before HW at 2 kn; slack 15 min about
    # HW +3 h, then the ebb WSW, hardest from HW +4 h 50 min to +5 h 50 min at 1.7 kn
    'Dunkerque':  dict(fs=67.5, es=247.5, fb=-2.5, fm=-1 / 6, eb=3.125, em=5.33, fk=2.0, ek=1.7, src='§6.24'),
}
PERIOD = 360 / 28.984


def jd_greg(y, m, d):
    if m <= 2: y -= 1; m += 12
    A = y // 100; B = 2 - A + A // 4
    return int(365.25 * (y + 4716)) + int(30.6001 * (m + 1)) + d + B - 1524.5


def radec(jd):
    T = (jd - 2451545.0) / 36525
    Lp = 218.3164477 + 481267.88123421 * T; D = 297.8501921 + 445267.1114034 * T
    M = 357.5291092 + 35999.0502909 * T; Mp = 134.9633964 + 477198.8675055 * T; F = 93.2720950 + 483202.0175233 * T
    lm = Lp + 6.289 * math.sin(Mp * R) + 1.274 * math.sin((2 * D - Mp) * R) + 0.658 * math.sin(2 * D * R) \
        + 0.214 * math.sin(2 * Mp * R) - 0.186 * math.sin(M * R) - 0.114 * math.sin(2 * F * R)
    bm = 5.128 * math.sin(F * R)
    ls = 280.46646 + 36000.76983 * T + (1.914602 - 0.004817 * T) * math.sin(M * R) + 0.019993 * math.sin(2 * M * R)
    eps = 23.4393 - 0.0130 * T
    def ra(l, b):
        return math.atan2(math.sin(l * R) * math.cos(eps * R) - math.tan(b * R) * math.sin(eps * R), math.cos(l * R)) / R
    # the equation of time from the same sun, so local true solar time can be turned into UT
    L0 = 280.46646 + 36000.76983 * T
    eot = (L0 - 0.0057183 - ra(ls, 0)) % 360
    if eot > 180: eot -= 360
    return ra(lm, bm), ra(ls, 0), eot / 15, (lm - ls) % 360


def tide_at(port, y, m, d, hr):
    """hr in hours of local true solar time. Returns (height about mean level, metres per hour, the moon's elongation)."""
    P = PORTS[port]
    S = (P['pmve'] - P['bmve']) / 2; N = (P['pmme'] - P['bmme']) / 2
    m2, s2 = (S + N) / 2, (S - N) / 2
    dl, dm = phases(m2, s2, P.get('age', AGE_H))
    def h(t):
        jd = jd_greg(y, m, d) + (t - P['lon'] / 15) / 24      # local mean time to UT, then true to mean by the equation of time
        ram, ras, eot, el = radec(jd)
        jd -= eot / 24
        ram, ras, eot, el = radec(jd)
        Hs = 15 * (t - 12); Hm = Hs + (ras - ram)
        return m2 * math.cos((2 * (Hm - 14.492 * P['et']) - dm) * R) + s2 * math.cos((2 * (Hs - 15 * P['et']) - dm - dl) * R), el
    h0, el = h(hr); h1, _ = h(hr + 0.1)
    return h0, (h1 - h0) / 0.1, el, m2, s2


def phases(m2, s2, age):
    """S2's lag behind M2 (degrees) from the age of the tide, and M2's own offset dm that keeps the sum's high water at the
    establishment on the day of syzygy: on that day, tau hours after noon, h = m2 cos(28.984 (tau - Et) - dm)
    + s2 cos(30 (tau - Et) - dm - dl), and dh/dtau = 0 at tau = Et gives 28.984 m2 sin dm + 30 s2 sin(dm + dl) = 0."""
    dl = age * (30.0 - 28.984)
    lo, hi = -90.0, 0.0
    f = lambda d: 28.984 * m2 * math.sin(d * R) + 30 * s2 * math.sin((d + dl) * R)
    for _ in range(60):
        mid = (lo + hi) / 2
        if f(lo) * f(mid) <= 0: hi = mid
        else: lo = mid
    return dl, (lo + hi) / 2


def stream_at(port, t_hw, range_m):
    """t_hw: hours since the nearest local high water (negative before it). Returns (which, set, knots, began, turns), the
    last two in hours from the same high water."""
    S = STREAMS[port]; T = PERIOD
    fb, fm, eb, em = S['fb'], S['fm'], S['eb'], S['em']
    # put every given hour in one cycle starting at the flood's beginning (or its maximum if the beginning is not given)
    if fb is None: fb = (fm + em) / 2 if em < fm else (fm + em - T) / 2      # halfway between the ebb's max and the flood's
    while fm is not None and fm < fb: fm += T
    while em is not None and em < fb: em += T
    if eb is None: eb = (fm + em) / 2
    while eb < fb: eb += T
    if fm is None: fm = (fb + eb) / 2
    if em is None: em = (eb + fb + T) / 2
    t = t_hw
    while t < fb: t += T
    while t >= fb + T: t -= T
    scale = range_m / (PORTS[port]['pmve'] - PORTS[port]['bmve'])
    if t < eb:
        q = math.sin(math.pi / 2 * (t - fb) / (fm - fb)) if t < fm else math.cos(math.pi / 2 * (t - fm) / (eb - fm))
        which, st, k, began, turns = 'flood', S['fs'], S['fk'] * q * scale, fb, eb
    else:
        q = math.sin(math.pi / 2 * (t - eb) / (em - eb)) if t < em else math.cos(math.pi / 2 * (t - em) / (fb + T - em))
        which, st, k, began, turns = 'ebb', S['es'], S['ek'] * q * scale, eb, fb + T
    off = t_hw - t                                       # back to hours from the caller's high water
    return which, st, k, began + off, turns + off


def nearest_port(lon):
    return min(PORTS, key=lambda k: abs(PORTS[k]['lon'] - lon))


def hw_times(port, y, m, d, hr):
    """high and low waters within six and a half hours of the hour, by a 6-minute scan"""
    ts = [hr - 6.5 + i * 0.1 for i in range(131)]
    hs = [tide_at(port, y, m, d, t)[0] for t in ts]
    out = []
    for i in range(1, len(ts) - 1):
        if hs[i] >= hs[i - 1] and hs[i] > hs[i + 1]: out.append(('high water', ts[i], hs[i]))
        if hs[i] <= hs[i - 1] and hs[i] < hs[i + 1]: out.append(('low water', ts[i], hs[i]))
    return out


def clock(t):
    t %= 24; mi = int(round(t * 60)) % 1440
    return f'{mi // 60:02d}:{mi % 60:02d}'


def main():
    path = sys.argv[1]; write = '--write' in sys.argv
    D = json.load(open(path))
    for b in D['battles']:
        box = PATCH.get(b['id'])
        if box is None: continue          # a battle with no tidal patch keeps whatever stream its record authors (Myeongnyang)
        for c in b.get('campaign', []):
            if box is None: continue
            s = c.get('sun') or {}
            inside = box[0] < c['lon'] < box[2] and box[1] < c['lat'] < box[3]
            if not inside or not s.get('md') or not isinstance(s.get('h'), (int, float)) or s.get('at'):
                for k in ('tide', 'cs', 'ck'): c.pop(k, None)
                continue
            port = nearest_port(c['lon'])
            h, rate, el, m2, s2 = tide_at(port, b['year'], s['md'][0], s['md'][1], s['h'])
            ev = hw_times(port, b['year'], s['md'][0], s['md'][1], s['h'])
            # r415: the stream, counted from the nearest high water of the same height model, scaled by the day's range
            hws = [e for e in hw_times(port, b['year'], s['md'][0], s['md'][1], s['h']) if e[0] == 'high water']
            hw = min(hws, key=lambda e: abs(e[1] - s['h']))
            ext = hw_times(port, b['year'], s['md'][0], s['md'][1], hw[1])
            rng = hw[2] - min(v for k, _, v in ext if k == 'low water')
            which, st, kn, began, turns = stream_at(port, s['h'] - hw[1], rng)
            phase = 'new' if el < 45 or el > 315 else 'full' if 135 < el < 225 else 'first quarter' if el < 180 else 'last quarter'
            print(f"{b['id']} {c['d']:>8} {clock(s['h'])} {port:10} h {h:+.2f} m, {'rising' if rate > 0 else 'falling'} "
                  f"{abs(rate):.2f} m/h; moon {el:.0f} deg from the sun ({phase}); "
                  + '; '.join(f'{k} {clock(t)} {v:+.1f}' for k, t, v in ev)
                  + f"; range {rng:.2f} m; the {which} sets {st:.1f} at {kn:.2f} kn, began {clock(hw[1] + began)}, turns {clock(hw[1] + turns)}")
            if write:
                c['tide'] = {'h': round(h, 2), 'rise': 1 if rate > 0 else -1, 'port': port,
                             'ev': [[k, clock(t), round(v, 1)] for k, t, v in ev],
                             's': [which, clock(hw[1] + began), clock(hw[1] + turns)]}
                c['cs'] = st; c['ck'] = round(kn, 1)
    if write:
        open(path, 'w').write(json.dumps(D, ensure_ascii=False, separators=(',', ':')))


if __name__ == '__main__':
    main()
