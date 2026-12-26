// Pulse Point — pure game logic. No DOM, deterministic given a seed.
// Everything here is unit-tested in tests/engine.test.mjs.

export const CONFIG = {
  durationMs: 60_000,
  levels: 10,
  baseRadius: 0.085,
  minRadius: 0.045,
  baseTtl: 2600,
  minTtl: 1400,
  decoyFromMs: 15_000,
  baseGapMs: 620,
  minGapMs: 260,
  goldChance: 0.12,
  decoyChanceMax: 0.22,
};

/** Small deterministic PRNG (mulberry32). */
export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function dailySeed(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return Number(y + m + d);
}

export function createGame({ seed = 1, now = 0, durationMs = CONFIG.durationMs } = {}) {
  return {
    seed,
    rng: mulberry32(seed >>> 0),
    durationMs,
    startedAt: now,
    endsAt: now + durationMs,
    score: 0,
    combo: 0,
    bestCombo: 0,
    hits: 0,
    stray: 0,
    decoysHit: 0,
    golds: 0,
    expired: 0,
    reactionSum: 0,
    reactionCount: 0,
    reactionBest: Infinity,
    target: null,
    seq: 0,
    over: false,
  };
}

export function elapsedOf(state, now) {
  return Math.max(0, Math.min(state.durationMs, now - state.startedAt));
}

/** 1..10, one level every tenth of the run. */
export function levelAt(state, now) {
  const t = elapsedOf(state, now) / state.durationMs;
  return Math.min(CONFIG.levels, 1 + Math.floor(t * CONFIG.levels));
}

/** Combo multiplier: 1x, then 2x at 5, 3x at 10, 4x at 15 (capped). */
export function multiplierFor(combo) {
  return 1 + Math.min(3, Math.floor(combo / 5));
}

// Pause after a target is cleared before the next one appears; shortens with level.
export function spawnGap(state, now) {
  const t = elapsedOf(state, now) / state.durationMs;
  return Math.round(CONFIG.baseGapMs - (CONFIG.baseGapMs - CONFIG.minGapMs) * Math.min(1, Math.max(0, t)));
}

export function spawnTarget(state, now) {
  const elapsed = elapsedOf(state, now);
  const progress = Math.min(1, elapsed / state.durationMs);
  const rng = state.rng;
  const radius = CONFIG.baseRadius - (CONFIG.baseRadius - CONFIG.minRadius) * progress;
  const margin = radius + 0.02;
  const x = margin + rng() * (1 - 2 * margin);
  const y = margin + rng() * (1 - 2 * margin);

  const decoyChance = elapsed > CONFIG.decoyFromMs
    ? Math.min(CONFIG.decoyChanceMax, 0.08 + progress * 0.16)
    : 0;
  const roll = rng();
  let kind = 'normal';
  if (roll < decoyChance) kind = 'decoy';
  else if (roll < decoyChance + CONFIG.goldChance) kind = 'gold';

  const ttlBase = CONFIG.baseTtl - (CONFIG.baseTtl - CONFIG.minTtl) * progress;
  const ttl = Math.round(kind === 'decoy' ? ttlBase * 0.8 : kind === 'gold' ? ttlBase * 0.78 : ttlBase);
  const r = kind === 'gold' ? radius * 0.72 : kind === 'decoy' ? radius * 0.85 : radius;

  state.target = {
    id: ++state.seq,
    x, y, r, kind, ttl,
    bornAt: now,
    level: levelAt(state, now),
  };
  return state.target;
}

export function inTarget(target, x, y) {
  if (!target) return false;
  const dx = x - target.x;
  const dy = y - target.y;
  return dx * dx + dy * dy <= target.r * target.r;
}

/**
 * Resolve a pointer-down at normalised playfield coordinates.
 * Returns { hit, kind, points, combo, multiplier }.
 */
export function resolveClick(state, x, y, now) {
  const t = state.target;
  if (state.over || !t) return { hit: false, kind: null, points: 0, combo: state.combo, multiplier: multiplierFor(state.combo) };

  if (!inTarget(t, x, y)) {
    state.stray += 1;
    state.combo = 0;
    return { hit: false, kind: null, points: 0, combo: 0, multiplier: 1 };
  }

  if (t.kind === 'decoy') {
    state.decoysHit += 1;
    state.combo = 0;
    state.score = Math.max(0, state.score - 150);
    state.target = null;
    return { hit: true, kind: 'decoy', points: -150, combo: 0, multiplier: 1 };
  }

  const reaction = Math.max(0, now - t.bornAt);
  const mult = multiplierFor(state.combo);
  const speed = Math.max(0, 1 - reaction / t.ttl);
  const base = 100 + Math.round(100 * speed);
  const points = Math.round(base * mult * (t.kind === 'gold' ? 2 : 1));

  state.hits += 1;
  state.combo += 1;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  if (t.kind === 'gold') state.golds += 1;
  state.reactionSum += reaction;
  state.reactionCount += 1;
  state.reactionBest = Math.min(state.reactionBest, reaction);
  state.score += points;
  state.target = null;
  return { hit: true, kind: t.kind, points, combo: state.combo, multiplier: multiplierFor(state.combo) };
}

/**
 * Called every frame. If the current target ran out of time, count it and clear it.
 * Returns the expired target (or null).
 */
export function expireTarget(state, now) {
  const t = state.target;
  if (!t) return null;
  if (now - t.bornAt < t.ttl) return null;
  state.target = null;
  if (t.kind === 'decoy') return t;      // letting a decoy go is correct
  state.expired += 1;
  state.combo = 0;
  return t;
}

export function isOver(state, now) {
  return now >= state.endsAt;
}

export function result(state) {
  const shots = state.hits + state.stray + state.decoysHit;
  const accuracy = shots === 0 ? 0 : state.hits / shots;
  const avgReaction = state.reactionCount === 0 ? null : state.reactionSum / state.reactionCount;
  return {
    score: state.score,
    hits: state.hits,
    strays: state.stray,
    decoysHit: state.decoysHit,
    golds: state.golds,
    expired: state.expired,
    bestCombo: state.bestCombo,
    accuracy,
    avgReaction,
    bestReaction: state.reactionCount === 0 ? null : state.reactionBest,
  };
}

export const RANKS = [
  { rank: 'S', min: 24000 },
  { rank: 'A', min: 16000 },
  { rank: 'B', min: 11000 },
  { rank: 'C', min: 6000 },
  { rank: 'D', min: 0 },
];

export function rankFor(score) {
  return RANKS.find((r) => score >= r.min).rank;
}
