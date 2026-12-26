# AI showcase — how Pulse Point was built

*Bonus-prize write-up (Best AI-Powered Workflow Story). All claims below are verifiable in this
repository's history and in `docs/pycharm-inspection-summary.txt`.*

## Short version

Pulse Point was built in one evening by **one person working with an AI coding agent**, and it was
reviewed by **JetBrains PyCharm 2025.3 Community** through its headless inspection CLI. The loop was:
the agent writes → the human decides → PyCharm checks → the agent fixes. The one time the loop
actually caught something the tests could not, it was PyCharm that found it.

## What the AI did

- Wrote the pure game engine (`js/engine.js`) and its 18 `node:test` unit tests.
- Wrote the canvas/DOM layer (`js/app.js`), the local leaderboard (`js/board.js`), the static
  server, and the CI workflow.
- Ran the calibration simulation (four skill profiles × 25 runs) and proposed the first rank
  thresholds. **The human rejected them**: the first pass made every profile an S, which makes the
  rank meaningless. The fix (an inter-target gap that tightens with the level, plus re-tuned
  thresholds) came out of that review — see `docs/CALIBRATION.md`.
- Drove a real headless Chrome over CDP to play a whole 60-second run by dispatching real
  `pointerdown` events at the live target, then recorded a 79-second narrated demo video from the
  same session.
- Wrote this file.

## What the human did

- Chose the category and the problem: a booth game for the Cloud9 × JetBrains stand, not a data
  science notebook.
- Said "no" to the first scoring distribution and asked for a reason it would be fun.
- Decided what counts as *done* (a run that can be replayed by a stranger with one click) and
  what does not (a feature list).
- Read every screenshot and every number before they were called finished.

## The JetBrains moment

**JetBrains PyCharm 2025.3 Community**, installed from the official dmg, ran its bundled deep
inspection headlessly over the repository:

```bash
/Applications/PyCharm.app/Contents/bin/inspect.sh "$PWD" \
  "$HOME/Library/Application Support/JetBrains/PyCharm2025.3/inspection/PROJECT_DEFAULT.xml" \
  /tmp/jobs/pycharm-report
```

It parsed the ES modules across `app.js` ← `engine.js` ← `board.js` and reported:

| inspection | count | what |
| --- | ---: | --- |
| `ES6UnusedImports` | 3 | `CONFIG`, `dayKey` in `js/app.js`; `CONFIG` in `scripts/calibrate.mjs` |
| `JSUnusedLocalSymbols` | 3 | `pointerDown`, `fmt` in `js/app.js`; `playOnce` in `scripts/calibrate.mjs` |

All six were leftovers from earlier iterations. The unit tests were green — dead imports do not
fail a test — and the game played fine. PyCharm is what pointed at them.

The agent fixed all six, re-ran the inspection, and both classes came back **0**. The full
before/after summary is in `docs/pycharm-inspection-summary.txt`; the working notes are in
`docs/TOOLING.md`.

## What did not work

Honesty is part of the workflow: **JetBrains Junie** (AI Coding Agent) and **JetBrains Air**
were both tried first and both wanted a JetBrains account that this machine could not create
(Junie's GitHub sign-in was answered with *"The user has denied your application access."*).
That is why the tool in this submission is PyCharm Community — no account required — and why
this write-up credits the *inspector*, not an AI agent built by JetBrains. The coding agent was
a general-purpose one.

## The takeaway

The AI was at its best when it was *generating candidates to check* — tests, simulations,
screenshots, fixes — and at its worst when it was allowed to grade its own work. The two things
that made the difference were both human-shaped: **say what "done" means**, and **let a different
tool check the result**. That is the workflow worth repeating.
