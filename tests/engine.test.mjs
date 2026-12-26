import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONFIG, mulberry32, createGame, levelAt, multiplierFor, spawnTarget, spawnGap, resolveClick,
  expireTarget, isOver, result, rankFor, dailySeed,
} from '../js/engine.js';
import { readBoard, addScore, resetBoard, readName, writeName, dayKey, KEEP, BOARD_KEY } from '../js/board.js';

function memStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}

function freshGame(extra = {}) {
  const g = createGame({ seed: 42, now: 0, ...extra });
  return g;
}

function spawnAt(g, now, x, y, kind = 'normal', ttl = 2000) {
  g.seq += 1;
  g.target = { id: g.seq, x, y, r: 0.1, kind, ttl, bornAt: now, level: 1 };
  return g.target;
}

test('mulberry32 is deterministic and in [0,1)', () => {
  const a = mulberry32(123), b = mulberry32(123);
  for (let i = 0; i < 50; i++) { const v = a(); assert.equal(v, b()); assert.ok(v >= 0 && v < 1); }
});

test('dailySeed is a number built from the local date', () => {
  const s = dailySeed(new Date(2027, 0, 15));
  assert.equal(s, 20270115);
});

test('level rises from 1 to 10 across the run', () => {
  const g = freshGame();
  assert.equal(levelAt(g, 0), 1);
  assert.equal(levelAt(g, CONFIG.durationMs * 0.1), 2);
  assert.equal(levelAt(g, CONFIG.durationMs * 0.95), 10);
  assert.equal(levelAt(g, CONFIG.durationMs + 5000), 10);
});

test('multiplier grows every five hits and caps at x4', () => {
  assert.equal(multiplierFor(0), 1);
  assert.equal(multiplierFor(4), 1);
  assert.equal(multiplierFor(5), 2);
  assert.equal(multiplierFor(10), 3);
  assert.equal(multiplierFor(15), 4);
  assert.equal(multiplierFor(99), 4);
});

test('spawnTarget stays inside the playfield and shortens ttl over time', () => {
  const g = freshGame();
  for (let i = 0; i < 200; i++) {
    const t = spawnTarget(g, (i / 200) * CONFIG.durationMs);
    assert.ok(t.x - t.r >= 0 && t.x + t.r <= 1, 'x inside');
    assert.ok(t.y - t.r >= 0 && t.y + t.r <= 1, 'y inside');
  }
  const early = spawnTarget(freshGame(), 0);
  const late = spawnTarget(freshGame(), CONFIG.durationMs - 1);
  assert.ok(late.ttl < early.ttl);
});

test('no decoys in the first 15 seconds', () => {
  const g = freshGame();
  let sawDecoy = false;
  for (let i = 0; i < 500; i++) {
    const t = spawnTarget(g, (i / 500) * CONFIG.decoyFromMs * 0.99);
    if (t.kind === 'decoy') sawDecoy = true;
  }
  assert.equal(sawDecoy, false);
});

test('a cyan click scores, increments combo and clears the target', () => {
  const g = freshGame();
  spawnAt(g, 1000, 0.5, 0.5);
  const res = resolveClick(g, 0.5, 0.5, 1100);
  assert.equal(res.hit, true);
  assert.equal(res.kind, 'normal');
  assert.ok(res.points >= 100);
  assert.equal(g.combo, 1);
  assert.equal(g.target, null);
  assert.equal(g.hits, 1);
});

test('a miss breaks the combo but a decoy hit costs 150', () => {
  const g = freshGame();
  g.combo = 7; g.score = 1000;
  spawnAt(g, 0, 0.5, 0.5);
  resolveClick(g, 0.1, 0.1, 100);
  assert.equal(g.combo, 0);
  assert.equal(g.stray, 1);

  g.combo = 7; g.score = 1000;
  spawnAt(g, 0, 0.5, 0.5, 'decoy');
  const res = resolveClick(g, 0.5, 0.5, 100);
  assert.equal(res.points, -150);
  assert.equal(g.score, 850);
  assert.equal(g.combo, 0);
  assert.equal(g.decoysHit, 1);
});

test('gold targets pay double', () => {
  const g = freshGame();
  spawnAt(g, 1000, 0.5, 0.5, 'normal');
  const a = resolveClick(g, 0.5, 0.5, 1100).points;
  spawnAt(g, 1000, 0.5, 0.5, 'gold');
  const b = resolveClick(g, 0.5, 0.5, 1100).points;
  assert.equal(b, a * 2);
  assert.equal(g.golds, 1);
});

test('faster clicks score more', () => {
  const g1 = freshGame(); spawnAt(g1, 1000, 0.5, 0.5); const fast = resolveClick(g1, 0.5, 0.5, 1050).points;
  const g2 = freshGame(); spawnAt(g2, 1000, 0.5, 0.5); const slow = resolveClick(g2, 0.5, 0.5, 2100).points;
  assert.ok(fast > slow);
});

test('expiry: cyan fades and breaks combo, decoys can be ignored', () => {
  const g = freshGame();
  g.combo = 5; g.score = 500;
  spawnAt(g, 0, 0.5, 0.5, 'normal', 1000);
  assert.equal(expireTarget(g, 999), null);
  assert.ok(expireTarget(g, 1000));
  assert.equal(g.combo, 0);
  assert.equal(g.expired, 1);

  spawnAt(g, 0, 0.5, 0.5, 'decoy', 1000);
  assert.ok(expireTarget(g, 1000));
  assert.equal(g.combo, 0);
  assert.equal(g.score, 500);
});

test('the run ends at the duration and result() reports accuracy', () => {
  const g = freshGame();
  assert.equal(isOver(g, CONFIG.durationMs - 1), false);
  assert.equal(isOver(g, CONFIG.durationMs), true);
  spawnAt(g, 0, 0.5, 0.5); resolveClick(g, 0.5, 0.5, 100);
  resolveClick(g, 0.1, 0.1, 200); // miss after target cleared -> stray? target null so no count
  const r = result(g);
  assert.equal(r.hits, 1);
  assert.equal(typeof r.accuracy, 'number');
  assert.equal(typeof r.bestReaction, 'number');
});

test('rankFor maps scores to the five ranks', () => {
  assert.equal(rankFor(30000), 'S');
  assert.equal(rankFor(16000), 'A');
  assert.equal(rankFor(11000), 'B');
  assert.equal(rankFor(6000), 'C');
  assert.equal(rankFor(0), 'D');
});

// ---------------- board

test('board keeps the top five, best first, per day', () => {
  const s = memStorage();
  const day = '2026-12-26';
  for (const score of [100, 900, 500, 700, 300, 800]) addScore(s, { name: 'p', score, at: 1000 + score, day });
  const b = readBoard(s, day);
  assert.equal(b.length, KEEP);
  assert.deepEqual(b.map((e) => e.score), [900, 800, 700, 500, 300]);
  assert.equal(readBoard(s, '2026-12-27').length, 0);
});

test('addScore returns the 1-based rank and ignores zero scores', () => {
  const s = memStorage();
  const day = dayKey();
  assert.equal(addScore(s, { name: 'a', score: 0, day }).rank, 0);
  addScore(s, { name: 'a', score: 100, at: 1, day });
  const r = addScore(s, { name: 'b', score: 300, at: 2, day });
  assert.equal(r.rank, 1);
  assert.equal(r.board[0].name, 'b');
});

test('names are trimmed, capped at 14 chars and blank becomes anon', () => {
  const s = memStorage();
  const r = addScore(s, { name: '  a-very-long-player-name  ', score: 10, at: 5, day: '2026-01-01' });
  assert.equal(r.board[0].name.length, 14);
  const r2 = addScore(s, { name: '   ', score: 20, at: 6, day: '2026-01-01' });
  assert.equal(r2.board[0].name, 'anon');
});

test('resetBoard clears scores; names are remembered separately', () => {
  const s = memStorage();
  addScore(s, { name: 'me', score: 100, day: '2026-01-01' });
  writeName(s, '  wang  ');
  assert.equal(readName(s), 'wang');
  resetBoard(s);
  assert.equal(s.getItem(BOARD_KEY), null);
  assert.equal(readBoard(s, '2026-01-01').length, 0);
  assert.equal(readName(s), 'wang');
});

test('spawnGap shrinks over the run and stays within its bounds', () => {
  const g = freshGame();
  const early = spawnGap(g, 0);
  const late = spawnGap(g, CONFIG.durationMs - 1);
  assert.equal(early, CONFIG.baseGapMs);
  assert.ok(late < early);
  assert.ok(late >= CONFIG.minGapMs);
});
