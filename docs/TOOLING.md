# JetBrains tooling

**Tool used: JetBrains PyCharm 2025.3 Community** (build PY-253.28294.336), installed from the
official `download.jetbrains.com/python/pycharm-2025.3-aarch64.dmg` (1.14 GB) on 2026-12-26 and
driven headlessly through its bundled `inspect.sh` CLI.

## What it did

1. **Ran the project's own deep static inspection** on the whole repository:

   ```bash
   /Applications/PyCharm.app/Contents/bin/inspect.sh "$PWD" \
     "$HOME/Library/Application Support/JetBrains/PyCharm2025.3/inspection/PROJECT_DEFAULT.xml" \
     /tmp/jobs/pycharm-report
   ```

   PyCharm parsed the JS modules, resolved ESM imports between `js/app.js`, `js/engine.js`
   and `js/board.js`, and wrote ~1 MB of XML findings (13 inspection classes).

2. **It found 6 real code-quality problems that the unit tests do not see** — dead imports and
   dead variables left from an earlier iteration:

   | inspection | count | where |
   | --- | ---: | --- |
   | `ES6UnusedImports` | 3 | `CONFIG`, `dayKey` (js/app.js), `CONFIG` (scripts/calibrate.mjs) |
   | `JSUnusedLocalSymbols` | 3 | `pointerDown`, `fmt` (js/app.js), `playOnce` (scripts/calibrate.mjs) |

3. **I fixed all 6** and re-ran the same inspection. Both inspection classes now report
   **0 problems** (`docs/pycharm-inspection-summary.txt`; the XML reports are not committed
   because they are ~1 MB each).

After the cleanup: `node --test tests/*.test.mjs` → **18/18 pass**, and
`node scripts/calibrate.mjs` still runs.

The remaining `JSUnresolvedReference` entries are weak warnings raised because no Node type
definitions are bundled (e.g. `process`, `argv`) plus the Firefox fallback
`webkitAudioContext`; they are not defects.

## What was tried and did not work (for the record)

| attempt | outcome |
| --- | --- |
| `brew install --cask jetbrains-air` → /Applications/Air.app 262.834.70 | installed, launched, sits at "Choose Your Region" |
| Junie CLI 26.9.7 via `npm i -g @jetbrains/junie` | installed, runs; sign-in needed |
| Junie sign-in through GitHub OAuth | JetBrains login page answered *"The user has denied your application access."* (three attempts) |
| Junie with the TokenHub key as an OpenAI-compatible provider | rejected — the model list is fixed and TokenHub's model id is not in it |

That is why the tool used for the submission is PyCharm Community's inspector, which needs no
account.
