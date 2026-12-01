/* HOW MUCH OF THE WATER IS WHITE: Monahan and O'Muircheartaigh's share for the wind, cut from what the crests and the patches hold at
   this point (r396, r397; a chunk since r402, when the map's sea took it). crestN is the crests that are seen over the deviation of all of
   them, seenC the share of the variance seen, patchN and seenP the same of the patches. */
float capFoam(float wind, float crestN, float seenC, float patchN, float seenP) {
  float W = clamp(3.84e-6 * pow(max(wind, 0.1), 3.41) / 0.485, 1e-5, 0.4);   // 0.485: the share of a breaker's patch that is white
  float tq = sqrt(-2.0 * log(W));
  float cut = tq - (2.515517 + tq * (0.802853 + tq * 0.010328)) / (1.0 + tq * (1.432788 + tq * (0.189269 + tq * 0.001308)));
  /* r397: what a pixel is too wide to show of the crests and of the patches is a spread about what it does show, and the
     share of it over the cut is a normal tail (0.5 exp(-0.717x - 0.416x^2), within 2 per cent to x = 3), so the far sea
     keeps its share of white. cut is for a normal surface and 0.823 cut + 0.306 for this one, whose four waves and noise
     have thinner tails (fitted over 4-15 m/s, r396 fit.py). */
  float shown = 0.36 * seenC + 0.64 * seenP * seenP;
  float high = 0.60 * crestN + 0.80 * patchN * seenP;
  float over = (mix(cut, 0.823 * cut + 0.306, shown) - high) / sqrt(1.0 - shown + 0.0034);
  float tail = 0.5 * exp(-0.717 * abs(over) - 0.416 * over * over);
  return over > 0.0 ? tail : 1.0 - tail;
}
