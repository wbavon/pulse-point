// Local-only leaderboard. No network, no accounts — works offline at the booth.
export const BOARD_KEY = 'pulsepoint.board.v1';
export const NAME_KEY = 'pulsepoint.name.v1';
export const KEEP = 5;

export function dayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function safeParse(raw) {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/** All entries for one day, best first. */
export function readBoard(storage, day = dayKey()) {
  const all = safeParse(storage.getItem(BOARD_KEY) || '[]');
  return all
    .filter((e) => e && e.day === day && typeof e.score === 'number')
    .sort((a, b) => b.score - a.score || a.at - b.at)
    .slice(0, KEEP);
}

/**
 * Insert a run. Returns { board, rank } where rank is 1-based, or 0 when it
 * did not make the board.
 */
export function addScore(storage, { name, score, at = Date.now(), day = dayKey() }) {
  if (typeof score !== 'number' || !Number.isFinite(score) || score <= 0) {
    return { board: readBoard(storage, day), rank: 0 };
  }
  const cleanName = String(name || '').trim().slice(0, 14) || 'anon';
  const all = safeParse(storage.getItem(BOARD_KEY) || '[]');
  const entry = { name: cleanName, score: Math.round(score), at, day };
  all.push(entry);
  all.sort((a, b) => b.score - a.score || a.at - b.at);
  // keep the top KEEP per day to stop storage growing forever
  const byDay = new Map();
  const kept = [];
  for (const e of all) {
    const n = (byDay.get(e.day) || 0) + 1;
    if (n <= KEEP) { byDay.set(e.day, n); kept.push(e); }
  }
  storage.setItem(BOARD_KEY, JSON.stringify(kept.slice(0, 500)));
  const board = readBoard(storage, day);
  const idx = board.findIndex((e) => e.at === at && e.score === entry.score && e.name === entry.name);
  return { board, rank: idx < 0 ? 0 : idx + 1 };
}

export function resetBoard(storage) {
  storage.removeItem(BOARD_KEY);
}

export function readName(storage) {
  return storage.getItem(NAME_KEY) || '';
}
export function writeName(storage, name) {
  storage.setItem(NAME_KEY, String(name || '').trim().slice(0, 14));
}
