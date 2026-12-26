# Rank calibration

The rank thresholds (D/C/B/A/S) are not guesses. They come from a Monte-Carlo
simulation of the real `engine.js` across four assumed player profiles, 25 runs each.

Script: the calibration loop is reproduced in `scripts/calibrate.mjs`.

Model: reaction time ~ Normal(mu, sigma), clipped at 120 ms; miss rate is the chance
of a stray click; decoys are clicked 12% of the time (i.e. 88% are correctly ignored).

| profile | mu (ms) | sigma | score median | p10 | p90 |
| --- | ---: | ---: | ---: | ---: | ---: |
| casual  | 420 | 120 | 14,141 | 12,802 | 20,203 |
| average | 320 | 80  | 17,171 | 12,875 | 23,022 |
| good    | 250 | 60  | 21,299 | 17,928 | 30,708 |
| great   | 200 | 40  | 25,420 | 19,740 | 34,345 |

Thresholds chosen from this: **S 24,000 · A 16,000 · B 11,000 · C 6,000 · D below**.

So a casual player lands around C/B, an average player around B/A, and S is
roughly the top of the "great" profile — hard but reachable in a minute.

(A first pass without the post-target spawn gap gave everyone 20k–50k and every
profile an S. The gap + recalibration is why the numbers now look like this.)

Numbers are from a re-run of `node scripts/calibrate.mjs` (simulation is stochastic; expect small variation between runs). The median ranks are B / A / A / S — the thresholds are deliberately at the upper end so S stays rare.
