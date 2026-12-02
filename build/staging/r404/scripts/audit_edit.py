#!/usr/bin/env python3
"""r404: A-BTSUN into Research/audit-hulls.js (argv[1]). Asserted."""
import sys
P = sys.argv[1]; s = open(P).read()
ANCHOR = "  /* ── A-GROUND (round 402): THE CLOSE-UP'S LAND IS ONE SURFACE"
assert s.count(ANCHOR) == 1
RULE = r"""  /* ── A-BTSUN (round 404): EVERY DAY OF A BATTLE HAS ITS OWN SUN, AT ITS HOUR. Each campaign day must carry a Gregorian date and a
     kind (recorded, read, inferred, fallback); a day that names an hour must say what words it read; every campaign states its calendar
     and its scale of words. The law is run against known suns: the declination at the solstices and the equinox, noon's height at
     38 degrees north, sunrise and sunset on the horizon, the morning sun in the east, the midnight sun under the horizon, and the frame's
     west on +X. In battle.js one vector is the sky's, the water's and the land's, the key and the ship's shaders take the hour's
     strength and colour, and BT_LAND_FRAG is lit by the close-up's law. Until r404 every day had one sun, 48 degrees up in the
     north-west, in four copies. */
  { const bad = (k, d) => say('battle', k, d), BTS = (typeof SHIPS_BT !== 'undefined') ? SHIPS_BT : null;
    if (!BTS || !BTS.btSunOf || !BTS.sunDecl) bad('a battle with one sun', 'no btSunOf or sunDecl');
    else { const D = (md, y) => BTS.sunDecl(md, y || 2000) * 180 / Math.PI, el = v => Math.asin(v.y) * 180 / Math.PI, az = v => (Math.atan2(-v.x, v.z) * 180 / Math.PI + 360) % 360;
      for (const [md, ky] of [[[6, 21], 23.44], [[12, 21], -23.44], [[3, 20], -0.3], [[9, 22], 0.4]]) if (Math.abs(D(md) - ky) > 0.8) bad('a sun at the wrong declination', `${D(md).toFixed(2)} on ${md} for ${ky}`);
      if (!(D([6, 21], -480) > 23.6 && D([6, 21], -480) < 23.9)) bad('an obliquity of the wrong century', `${D([6, 21], -480).toFixed(2)} at the solstice of 480 BC`);
      const b0 = { lat: 38, year: 2000 }, S = (sun) => BTS.btSunOf(b0, { sun });
      const noon = S({ md: [3, 20], h: 12 }).dir; if (Math.abs(el(noon) - 52) > 1 || Math.abs(az(noon) - 180) > 1) bad("a noon sun that is not in the south at 90 minus the latitude", `${el(noon).toFixed(1)} up at ${az(noon).toFixed(0)}`);
      const mo = S({ md: [3, 20], h: 9 }).dir; if (!(mo.x < 0 && az(mo) > 90 && az(mo) < 180)) bad('a morning sun in the west', `bearing ${az(mo).toFixed(0)}, x ${mo.x.toFixed(2)} (+X is west)`);
      for (const at of ['rise', 'set']) { const e = el(S({ md: [10, 17], at, h: 0 }).dir); if (Math.abs(e + 0.83) > 0.05) bad('a sunrise or sunset off the horizon', `${at}: ${e.toFixed(2)}`); }
      if (!(el(S({ md: [8, 7], h: 0.5 }).dir) < -15)) bad('a sun up at midnight', 'half past midnight at 38 north in August');
      const B = (APP.battles && APP.battles.battles) || [];
      for (const b of B) { if (!b.campaign || !b.fleets) continue;
        if (!b.sunProvenance) bad(b.id + ': a battle with no account of its hours', 'no sunProvenance');
        b.campaign.forEach((d, i) => { const s = d.sun;
          if (!s || !Array.isArray(s.md) || !(s.md[0] >= 1 && s.md[0] <= 12 && s.md[1] >= 1 && s.md[1] <= 31)) return bad(b.id + ': a day with no date for its sun', `day ${i}`);
          if (!['recorded', 'read', 'inferred', 'fallback'].includes(s.kind)) bad(b.id + ': an hour with no source', `day ${i}: kind ${s.kind}`);
          if (s.kind !== 'fallback' && !s.w) bad(b.id + ': an hour with no words', `day ${i}`);
          if (s.kind === 'fallback' && (isFinite(s.h) || s.at)) bad(b.id + ': a fallback that names an hour', `day ${i}`);
          const v = BTS.btSunOf(b, d).dir; if (!(Math.abs(Math.hypot(v.x, v.y, v.z) - 1) < 1e-6)) bad(b.id + ': a sun of the wrong length', `day ${i}`); }); } }
    const J = (typeof SHIPS_BT !== 'undefined' && SHIPS_BT.BT) || null;
    if (J && J.sky && J.sea) { if (J.sky.material.uniforms.uSun.value !== J.sunDir || J.sea.material.uniforms.uSun.value !== J.sunDir || (J.land && J.land.material.uniforms.uSun.value !== J.sunDir)) bad('a sky, a sea or a land under another sun', 'uSun is not BT.sunDir'); }
    if (!/vec3 L = normalize\(uSun\), K = normalize\(vec3\(L\.x, max\(L\.y, 0\.06 \+ 0\.04 \* moonlit\(L\.y\)\), L\.z\)\);/.test(SHADERS['BT_LAND_FRAG.frag']) || !/skyLit\(0\.0, dot\(normalize\(vP - uCam\), L\), L\) \* atmoBright\(uSun\)/.test(SHADERS['BT_LAND_FRAG.frag'])) bad("the Action's land under another sun", 'BT_LAND_FRAG does not take the close-up law');
  }

"""
s = s.replace(ANCHOR, RULE + ANCHOR)
open(P, 'w').write(s); print('audit edit: ok')
