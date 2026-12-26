# Devpost submission copy — Pulse Point

**Cloud9 x JetBrains: Sky's The Limit Hackathon 2026 — Category 3: Event Mini Game**

Live: https://wbavon.github.io/pulse-point/  ·  Code: https://github.com/wbavon/pulse-point (MIT)

---

## Tagline (short)

A 60-second reflex game built to run at a Cloud9 booth — mouse only, one-click replay, offline daily top five.

## Inspiration

A booth line moves fast. A good booth game has to be understood in one glance, be over in under three
minutes, reset for the next person without a host, and give people a reason to watch the screen.
I wanted a game that trains the exact skill Cloud9 players care about — reaction time — and is
honest about it: no fluff, the score is your hands.

## What it does

Pulse Point asks one question: *how fast are your hands?*

In 60 seconds you click cyan "pulses" as they appear. The quicker the click, the higher the score
(100–200 base). Gold pulses are worth double. Red "noise" is a trap: click it and you lose 150
points and your combo. Five hits in a row raises your multiplier (×2 at 5, ×3 at 10, ×4 at 15);
a miss, a trap or a faded pulse breaks it.

At the end you get a rank (D–S) and a stat line — accuracy, best combo, average reaction time,
gold pulses, decoys hit. If the score makes the daily top five you get to put a name on the board.

## How we built it

Vanilla HTML/CSS/JS. No framework, no build step, no dependencies at runtime.

- `js/engine.js` — the rules: seeded PRNG, target spawn, scoring, combo, expiry, ranks. **No DOM**,
  so the whole rule set is unit-testable in Node.
- `js/board.js` — the daily top-five board in `localStorage` (no network, no accounts).
- `js/app.js` — canvas rendering, pointer input, the three screens, WebAudio beeps.
- `index.html` + `styles.css` — one page, three screens, one how-to modal.

**Pacing is data, not vibes.** Ten levels over the minute: the target shrinks from 8.5% to 4.5% of
the stage and its time-to-live drops from 2.6 s to 1.4 s; a short gap after each target shortens
from 620 ms to 260 ms; decoys only start after 15 s. The D–S thresholds were set by simulating the
real engine at four skill levels (casual / average / good / great, 25 runs each) — see
`docs/CALIBRATION.md`. The first pass was far too generous (every profile got an S), which is why
the post-target gap exists and the ranks were re-tuned.

## JetBrains tooling

**JetBrains PyCharm 2025.3 Community** (build PY-253.28294.336). I drove its bundled headless
inspection CLI over the whole repository:

```bash
/Applications/PyCharm.app/Contents/bin/inspect.sh "$PWD" \
  "$HOME/Library/Application Support/JetBrains/PyCharm2025.3/inspection/PROJECT_DEFAULT.xml" \
  /tmp/jobs/pycharm-report
```

It parsed the ES modules across `app.js` / `engine.js` / `board.js` and returned ~1 MB of findings.
It found **6 real problems the unit tests cannot see** — 3 dead imports (`CONFIG`, `dayKey`;
`CONFIG` in `scripts/calibrate.mjs`) and 3 unused bindings (`pointerDown`, `fmt`,
`playOnce`). I fixed all six, re-ran the same inspection, and both classes report **0**.
Details: `docs/TOOLING.md`, `docs/pycharm-inspection-summary.txt`.

## Challenges we ran into

- **Fair difficulty.** First calibration gave everyone an S. Added a post-target gap and re-simulated
  until the distribution looked like a real game.
- **Booth-proof resets.** No state leaks between runs: every run builds a fresh engine state; the
  only persistent data is the daily board.
- **Testing without a DOM.** Keeping the engine free of `document`/`window` made 18 unit tests
  possible, and a real headless-Chrome run (real `pointerdown` events at the live target) covers
  the canvas wiring the unit tests can't see.
- **The tool gate.** Junie sign-in was blocked and Air wanted a region/login, so I used the
  headless inspector of PyCharm Community, which needs no account — and it turned into a real fix.

## What's next

- A remote "booth display" mode: one machine runs the game, a second screen mirrors the board.
- A round timer with a 3-minute queue countdown for the booth staff.
- More target types (moving decoys, shrinking rings) behind the same pure engine.

## Built with

javascript, html, css, canvas, webaudio, localstorage, node, node:test, github-pages, pycharm

## Links

- Live: https://wbavon.github.io/pulse-point/
- Code (MIT): https://github.com/wbavon/pulse-point
- Demo video: *(add the YouTube link after upload — 79 s, narrated; file in repo at media/pulse-point-demo.mp4)*
- Bonus Prize (Best AI-Powered Workflow Story) write-up: https://github.com/wbavon/pulse-point/blob/main/AI_SHOWCASE.md
- JetBrains tool notes: `docs/TOOLING.md`
- Testing instructions for judges: see the section below.

## Testing instructions (for Devpost "Testing instructions" field)

Open https://wbavon.github.io/pulse-point/ in Chrome or Firefox. Click **Play · 60 s** and click
the cyan pulses with the mouse; avoid the red noise; gold pulses are worth double. The run lasts
60 seconds and ends on a rank screen with a "Play again" button. No login, no API keys, no install.
For a fully local run: `node scripts/serve.mjs 4173` from the repo, then http://localhost:4173.
Tests: `npm test` → 18/18.
