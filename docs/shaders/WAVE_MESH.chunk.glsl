/* ── WHAT A MESH OF WATER CAN CARRY (round 397). uMesh is how far apart its points stand, as a share of their distance from
   its middle. A wave keeps its height while five points stand on it and has lost it at two and a half. sea.js has the same
   law, and floats a hull on what is left. A mesh that gives no uMesh carries everything. */
uniform float uMesh;
float meshVis(float r, float L) { return 1.0 - smoothstep(L / 5.0, L / 2.5, r * uMesh); }
/* ── A CREST HAS ENDS (round 397). One sine to a wave runs unbroken to the horizon, and eight of them cross in a lattice. A real
   train is a narrow band, so its crests are some wavelengths long and come in groups; the phase of each wave is carried back
   and forth along and across its run over nine and fifteen wavelengths, and the pattern travels at the group velocity, half the
   wave's own. sea.js has the same law (crestPhase). Class figures. */
float crestPhase(vec2 X, vec2 d, float k, float w, float t) {
  vec2 n = vec2(-d.y, d.x), Y = X - d * (0.5 * w / k * t);
  return 1.5 * sin(k * 0.11 * dot(n + 0.35 * d, Y) + 37.0 * k) + 1.5 * sin(k * 0.067 * dot(n - 0.60 * d, Y) + 91.0 * k);
}

/* ── r460: SHELTERED WATER HAS THE SEA ITS OWN FETCH RAISES. The day's sea (sea.js windSea) is the wind blowing over the fetch the
   day's record measures at its anchor, and until r460 every pixel of water carried it: the Fleet, a lagoon a few hundred metres
   across behind Chesil Beach, ran the Channel's swell and whitecaps. Each point of water now has its own fetch, the open water
   upwind of it (BTSHORE btFetchM, the Action alone), and the waves it carries are the ones a sea of that fetch holds: uFetchAmp[i]
   is wave i's share of its own amplitude where the fetch is 125, 500, 2000 and 8000 m (sea.js fetchAmp, the same SPM law and
   JONSWAP spectrum as the day's sea, read at the day's frequencies), and uFetchTo.z the day's own fetch, where the share is 1.
   lf is log2 of the point's fetch in metres. The day's fetch is Saville's mean of fifteen rays (Research/sea-fetch.py); the walk is
   one ray, so a point's walk is read against the anchor's own: f z / w, no more than z. At the anchor that is the record. */
#ifdef BT_TIDE
uniform vec4 uFetchAmp[8];
uniform vec4 uFetchTp;   // the local sea's peak period over the day's at the same four fetches (SEA_FRAG's whitecaps)
uniform vec4 uFetchTo;   // xy where the wind goes, in the scene's metres (+x west, +z north); z the day's fetch in metres, 0 for no
                         // shelter; w the same walk from the day's anchor, each ray no farther than z (0: not yet read)
float fetchSeg(float lf, float l0, float l1, float v0, float v1) { return mix(v0, v1, clamp((lf - l0) / max(l1 - l0, 1e-3), 0.0, 1.0)); }
/* linear in log2 fetch through the four levels and 1 at the day's own fetch; a level past the day's fetch stands at it (its share is 1) */
float fetchShare(vec4 a, float lf) {
  if (uFetchTo.z <= 0.0) return 1.0;
  float lF = log2(uFetchTo.z);
  if (lf >= lF) return 1.0;
  vec4 L = min(vec4(6.9658, 8.9658, 10.9658, 12.9658), vec4(lF));   // 125, 500, 2000, 8000 m
  if (lf < L.x) return a.x * sqrt(exp2(lf) / 125.0);
  if (lf < L.y) return fetchSeg(lf, L.x, L.y, a.x, a.y);
  if (lf < L.z) return fetchSeg(lf, L.y, L.z, a.y, a.z);
  if (lf < L.w) return fetchSeg(lf, L.z, L.w, a.z, a.w);
  return fetchSeg(lf, L.w, lF, a.w, 1.0);
}
#endif
