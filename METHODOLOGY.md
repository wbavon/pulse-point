# Methodology write-up — Pulse Point

**Category 3 · Event Mini Game · Cloud9 x JetBrains: Sky's The Limit Hackathon 2026**

## The problem I set out to solve

A Cloud9 booth has a queue. Whatever runs on that screen has to:

1. be understood without a sentence of explanation,
2. end in under three minutes so the line keeps moving,
3. reset completely for the next person without a host,
4. survive a whole day of strangers hammering it, and
5. leave a reason to stay — a score, a rank, a name on a board.

## The idea

**Pulse Point** asks one question — *how fast are your hands?* — a skill that is literally what
Cloud9's players train. You click cyan pulses; speed pays. Gold ones pay double. Red "noise" is a
trap; clicking it costs 150 and your combo. Ten levels in one minute, then a rank (D–S) and a stat
line, then one click to play again.

## The approach

### 1. Rules first, pixels second

The whole game lives in `js/engine.js` as a pure state machine: a seeded PRNG, target spawning,
the scoring formula, combo and expiry. No DOM, no timers, no globals — the caller passes `now`.
That makes every rule a unit test (18 of them, `node --test`).

The render loop (`js/app.js`) is a thin layer that reads that state and draws it. If the canvas
misbehaves, the rules are still right.

### 2. Difficulty as data

| knob | start | end of the minute |
| --- | ---: | ---: |
| target radius | 8.5% of the stage | 4.5% |
| time-to-live | 2600 ms | 1400 ms |
| gap after each target | 620 ms | 260 ms |
| decoy probability | 0 until 15 s | up to 22% |

The D–S thresholds (S 24,000 · A 16,000 · B 11,000 · C 6,000) come from simulating the real
engine with four player profiles — casual (mu 420 ms), average (320), good (250), great (200) —
25 runs each. The first pass gave every profile an S; that is what led to the inter-target gap
and the recalibration. `scripts/calibrate.mjs` reproduces it; `docs/CALIBRATION.md` has the table.

### 3. Built to survive a booth

- **Zero runtime dependencies, no build step:** `index.html` + three JS modules + one CSS file.
  Any static host works; the live copy is GitHub Pages.
- **Offline:** no network calls during play. The daily top-five lives in `localStorage`.
- **Resets between players:** every run creates a fresh engine state. The only shared state is the
  board (5 names, per day, names trimmed and capped at 14 chars).
- **Fast restart:** "Play again" starts a new run immediately; Space works too.
- **Sound is optional** (WebAudio beeps, one toggle) and never blocks input.

### 4. Verification, not vibes

- 18 unit tests cover scoring, gold ×2, decoy −150, combo break, expiry, level curve, rank
  boundaries, spawn bounds, the no-decoys-before-15s rule and the whole board module.
- A **real headless Chrome** plays a full run over CDP: the script reads the live target from the
  engine and dispatches real `pointerdown` events at its centre, then asserts the result screen.
  It caught a hang (a `window.prompt` in the result flow) that no unit test would have.
- **JetBrains PyCharm 2025.3 Community** ran its deep inspection headlessly over the repo
  (`inspect.sh`), found 6 dead imports / unused bindings, all fixed; the inspection is now clean
  for those classes. See `docs/TOOLING.md`.

## What makes it a Cloud9 x JetBrains entry

- The mechanic is competitive-gaming training (reaction time), not a generic quiz.
- It is built around the booth's real constraint: a line, a short session, a score to beat.
- The local daily top-five is the "come back and beat it" hook the brief asks for.
- JetBrains PyCharm was used as the review tool (inspection), with Junie/Air try-outs documented
  in `docs/TOOLING.md`.

## Known limits

- The board is per-browser, per-machine (by design: offline). A second screen that *mirrors*
  the board is not built — that is the next feature.
- No mobile layout tuning beyond a basic responsive breakpoint; the booth is a desktop monitor.
- The demo video's player is an automated one; it is a real run, not a human one.
