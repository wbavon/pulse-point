# Pulse Point

A 60-second reflex game built to run at a **Cloud9 × JetBrains event booth** — mouse only, no tutorial, resets cleanly between players, and keeps a local daily top-five board that works offline.

Built for **Cloud9 x JetBrains: Sky's The Limit Hackathon 2026 — Category 3: Event Mini Game**.

**Play it live: https://wbavon.github.io/pulse-point/**

![Pulse Point start screen](docs/screenshots/start.png)

## What it is

Booth lines move fast. Pulse Point asks one question — *how fast are your hands?* — and answers it in under a minute:

- **60 seconds · 10 levels.** Targets get smaller and faster as the run goes on.
- **Cyan pulse** — click it. The faster you click, the more it is worth (100–200 base).
- **Gold pulse** — 2× points.
- **Red "noise"** — do **not** click it. −150 points and the combo resets. Let it fade. (Decoys only start after 15 s, so the first moments stay friendly.)
- **Combo** — five hits in a row raises the multiplier, up to ×4. A miss, a decoy or a faded cyan breaks it.
- **Rank at the end** — D / C / B / A / S with the run's stats: accuracy, best combo, average reaction time, gold pulses, decoys hit.

The rank thresholds were calibrated by simulating ~25 runs at each of four skill levels (see `docs/CALIBRATION.md`), not guessed.

## Why it fits a booth

| Booth need | How Pulse Point does it |
| --- | --- |
| learned in 0 seconds | one instruction: click the cyan pulses, not the red |
| a session shorter than 3 minutes | 60 s, one click to replay |
| resets cleanly between players | every run starts a fresh state object; nothing carries over but the board |
| works offline | zero network calls at runtime; the board lives in `localStorage` |
| a reason to stay and watch | the daily top-five board, and a name prompt only when you make it |
| survives a long day | pure engine + tiny DOM layer; no server, no dependencies, no build step |

## Run it

```bash
# any static server works — no build step, no dependencies
node scripts/serve.mjs 4173      # → http://localhost:4173
# or: python3 -m http.server 4173
```

For a **kiosk** launch at the booth (Chrome, full screen):

```bash
open -na "Google Chrome.app" --args --kiosk "http://localhost:4173"
```

## Test it

```bash
npm test          # 18 unit tests, node:test, no dependencies
```

- `tests/engine.test.mjs` — scoring, combo, gold ×2, decoy −150, expiry, levels, ranks, spawn bounds, the first-15-seconds no-decoy rule, and the leaderboard (top 5, per day, name sanitising, reset).
- `scripts/browser-check.mjs` — optional: drives a real headless Chrome over CDP, plays a whole run by dispatching `pointerdown` at the live target, and asserts the result screen appears. (See `docs/BROWSER-TEST.md`.)

## Demo video

`media/pulse-point-demo.mp4` — 79 s, 1400×814, narrated. Title card (6 s) → one uninterrupted real
run in a real browser (63 s, 30 fps screencast of an automated player: 53 hits, 41,256, rank S) →
rules end card (10 s).

## How it is built

```
index.html          one page, three screens (start / play / result) + how-to modal
styles.css          the whole visual design
js/engine.js        pure rules: PRNG, targets, scoring, combo, expiry, ranks   ← unit-tested
js/board.js         local-only leaderboard in localStorage                   ← unit-tested
js/app.js           canvas rendering, pointer input, screens, sound           ← DOM only
scripts/serve.mjs   static server
tests/              node:test suites
docs/               design notes, calibration, browser test, submission copy
```

Engine and board have **no DOM access**, so all the rules are testable in Node. `app.js` is the only file that touches the canvas or `window`.

## JetBrains tooling

**PyCharm 2025.3 Community** (build PY-253.28294.336) — its bundled headless `inspect.sh`
ran the project's full deep inspection, found **6 live problems** (3 dead ESM imports, 3 unused
variables), all of which were fixed and re-checked to 0. Details and commands: `docs/TOOLING.md`;
findings summary: `docs/pycharm-inspection-summary.txt`.

## Bonus: AI workflow story

`AI_SHOWCASE.md` — what the AI agent did, what the human did, and the moment PyCharm's
headless inspection caught six problems the unit tests could not see.

## License

[MIT](LICENSE)
