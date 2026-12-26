import { CONFIG, createGame, spawnTarget, spawnGap, resolveClick, expireTarget, result, rankFor } from '../js/engine.js';

function playOnce({ seed, reactionMs, missRate = 0.08, decoyClickRate = 0.12, pollStep = 16 }) {
  const g = createGame({ seed, now: 0 });
  let now = 0, nextSpawnAt = 0;
  while (now < g.durationMs) {
    if (!g.target && now >= nextSpawnAt) { spawnTarget(g, now); }
    const t = g.target;
    if (t) {
      const r = reactionMs(now, t);
      if (now >= t.bornAt + r) {
        if (t.kind === 'decoy') {
          if (Math.random() < decoyClickRate) resolveClick(g, t.x, t.y, now);
          else { /* skip: let it expire naturally */ }
        } else if (Math.random() < missRate) {
          resolveClick(g, t.x + 0.3, t.y + 0.3, now); // stray click
          g.target = null;
        } else {
          resolveClick(g, t.x, t.y, now);
        }
        nextSpawnAt = now + spawnGap(g, now);
      }
    }
    expireTarget(g, now);
    now += pollStep;
  }
  return result(g);
}

for (const [label, mu, sd, miss] of [['casual', 420, 120, 0.12], ['average', 320, 80, 0.08], ['good', 250, 60, 0.05], ['great', 200, 40, 0.03]]) {
  const scores = [];
  for (let i = 0; i < 25; i++) {
    const g = createGame({ seed: 1000 + i, now: 0 });
    let now = 0, nextSpawnAt = 0;
    while (now < g.durationMs) {
      if (!g.target && now >= nextSpawnAt) spawnTarget(g, now);
      const t = g.target;
      if (t) {
        const z = Math.sqrt(-2 * Math.log(Math.random() + 1e-9)) * Math.cos(2 * Math.PI * Math.random());
        const react = Math.max(120, mu + z * sd);
        if (now >= t.bornAt + react) {
          if (t.kind === 'decoy') { if (Math.random() < 0.12) resolveClick(g, t.x, t.y, now); }
          else if (Math.random() < miss) { resolveClick(g, t.x + 0.3, t.y + 0.3, now); g.target = null; }
          else resolveClick(g, t.x, t.y, now);
          nextSpawnAt = now + spawnGap(g, now);
        }
      }
      expireTarget(g, now);
      now += 16;
    }
    scores.push(result(g).score);
  }
  scores.sort((a, b) => a - b);
  console.log(label.padEnd(8), 'median', scores[12], 'p10', scores[2], 'p90', scores[22], 'rank(median)', rankFor(scores[12]));
}
