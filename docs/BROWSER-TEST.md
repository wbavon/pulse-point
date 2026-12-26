# Browser test

A real-Chrome check for the things unit tests cannot see: that a full run starts,
that clicking the live target scores, and that the result screen appears.

## How

1. Start the static server: `node scripts/serve.mjs 4173`
2. Start headless Chrome with remote debugging:

   ```bash
   "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
     --headless=new --disable-gpu --remote-debugging-port=9333 \
     --user-data-dir=/tmp/pulse-prof --window-size=1400,900 about:blank &
   ```

3. Run the in-page driver (`scripts/browser-check.mjs`) which:

   - navigates to `http://127.0.0.1:4173/?debug=1&secs=6`
   - clicks **Play**
   - every 40 ms reads the live target from `window.__pulse` and calls
     `canvas.dispatchEvent(new PointerEvent('pointerdown', {clientX, clientY}))` at its centre
   - after the result screen appears, asserts the visible numbers

## Observed runs (2026-12-26)

| build | clicks | score | rank | hits | accuracy | combo | reaction |
| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: |
| before the spawn gap | 34 | 24,958 | S | 34 | 100% | 34 | 37 ms |
| after the spawn gap (final) | 14 | 6,339 | C | 14 | 100% | 14 | 41 ms |

The scripted player has perfect aim, so 100% accuracy is expected — this check is
about wiring (click → score → result → board), not about beating a human.

The `?debug` flag also exposes `window.__pulse`; it is loaded only when the URL has
`debug` in its query string and does nothing for players.
