# Devpost submission copy — Pulse Point

**Cloud9 x JetBrains: Sky's The Limit Hackathon 2026 — Category 3: Event Mini Game**

## Tagline
A 60-second reflex game built to run at a Cloud9 booth — mouse only, instant replay, local daily top five.

## What it does
Pulse Point asks one question: *how fast are your hands?*
In 60 seconds you click cyan "pulses" as they appear. The quicker the click, the higher the score.
Gold pulses are worth double. Red "noise" is a trap: click it and you lose 150 points and your combo.
Five hits in a row raises your multiplier (up to ×4); a miss, a trap or a faded pulse breaks it.
Rarity is tuned by studying the real numbers: the **×2 gold** and the **×4 combo** are the only ways to reach the top ranks.

At the end you get a rank (D–S) and a stat line — accuracy, best combo, average reaction time.
If your score makes the daily top five you get to put a name on the board.

## Why it is a booth game
- **Instant to learn** — one rule on the start screen; no tutorial, no keyboard needed.
- **Short and replayable** — the run is 60 seconds and "Play again" is one click.
- **Resets between players** — every run starts a brand-new state object; nothing carries over but the board.
- **Works offline** — zero network requests while playing; the board is `localStorage` on the machine.
- **A reason to stay** — the daily top five, and a name prompt only when you make it.
- **Reads fast in a line** — score, level, combo and a shrinking time bar are the whole HUD.

## The rules, honestly
| event | points |
| --- | --- |
| cyan pulse | 100–200 (faster = more) × combo multiplier |
| gold pulse | ×2 on top |
| red noise | −150 and combo reset |
| miss / faded cyan | combo reset (no points lost) |
| combo multiplier | ×1, ×2 at 5 hits, ×3 at 10, ×4 at 15 |

Ten levels over the minute: the target shrinks from 8.5% to 4.5% of the stage and its
time-to-live drops from 2.6 s to 1.4 s. Decoys only start after 15 seconds so the first
few pulses are friendly. The rank thresholds were set from a simulation of the real
engine at four skill levels, not guessed (see `docs/CALIBRATION.md`).

## How we built it
Vanilla HTML/CSS/JS, no framework, no build step, no dependencies at runtime.
- `js/engine.js` — deterministic rules (seeded PRNG, target spawn, scoring, combo, expiry, ranks) with **no DOM** — so it is testable in Node.
- `js/board.js` — local-only daily top-five board.
- `js/app.js` — canvas rendering + pointer input + the three screens.
- **18 unit tests** (`npm test`) plus a headless-Chrome run that plays a full game by dispatching real `pointerdown` events at the live target and checks the result screen.

## Judges — try it
```bash
node scripts/serve.mjs 4173   # → http://localhost:4173
npm test
```
No login, no API keys, no install. Any static server works; there is no build step.

## JetBrains tooling
See `docs/TOOLING.md` — *to fill in with the exact tool and session facts*.

## Links
- Code: https://github.com/wbavon/pulse-point
- (optional) demo video: *to record*
