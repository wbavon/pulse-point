// Pulse Point browser glue: canvas rendering + pointer input + screens.
// All game rules live in engine.js (pure, unit-tested); this file is DOM only.
import {
  CONFIG, createGame, elapsedOf, levelAt, multiplierFor, spawnTarget, spawnGap, resolveClick,
  expireTarget, isOver, result, rankFor, dailySeed,
} from './engine.js';
import { readBoard, addScore, resetBoard, readName, writeName, dayKey, KEEP } from './board.js';

const $ = (id) => document.getElementById(id);
const app = $('app');
const canvas = $('stage');
const ctx = canvas.getContext('2d');

const RANK_TITLES = {
  S: ['Flick god', 'That is a leaderboard-worthy run.'],
  A: ['Clutch reflexes', 'You kept the combo alive under pressure.'],
  B: ['Solid reflexes', 'Keep the combo alive to climb.'],
  C: ['Warming up', 'Stay on the cyan, skip the red.'],
  D: ['Warm-up lap', 'Watch for gold pulses — they are worth double.'],
};

let game = null;
let raf = 0;
let lastFrame = 0;
let lastTarget = null;
let pops = [];
let soundOn = true;
let audioCtx = null;
let pointerDown = false;
let displayScale = 1;

// ---------------------------------------------------------------- utilities
function resize() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(1, Math.round(rect.width * dpr));
  const h = Math.max(1, Math.round(rect.height * dpr));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  displayScale = dpr;
}

function beep(freq, ms, type = 'sine', gain = 0.08) {
  if (!soundOn) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + ms / 1000);
    o.connect(g).connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + ms / 1000);
  } catch {}
}

function fmt(n, digits = 0) {
  return Number.isFinite(n) ? n.toFixed(digits) : '–';
}

// ---------------------------------------------------------------- screens
function showScreen(name) {
  app.dataset.screen = name;
}

function renderBoard() {
  const list = readBoard(localStorage);
  for (const id of ['leaderboard-start', 'leaderboard-result']) {
    const el = $(id);
    if (!el) continue;
    el.innerHTML = '';
    for (const [i, e] of list.entries()) {
      const li = document.createElement('li');
      const pos = document.createElement('span'); pos.className = 'pos'; pos.textContent = String(i + 1);
      const nm = document.createElement('span'); nm.className = 'name'; nm.textContent = e.name;
      const pts = document.createElement('span'); pts.className = 'pts'; pts.textContent = e.score.toLocaleString();
      li.append(pos, nm, pts);
      if (game && game.lastEntry && e.at === game.lastEntry.at && e.score === game.lastEntry.score) li.classList.add('me');
      el.appendChild(li);
    }
  }
  const empty = readBoard(localStorage).length === 0;
  for (const id of ['board-empty', 'board-empty-2']) { const el = $(id); if (el) el.style.display = empty ? '' : 'none'; }
}

function startGame() {
  resize();
  const secs = Number(new URLSearchParams(location.search).get('secs') || 0);
  game = createGame({ seed: (dailySeed() + (Date.now() % 100000)) >>> 0, now: performance.now(), ...(secs > 0 ? { durationMs: secs * 1000 } : {}) });
  game.lastEntry = null;
  lastTarget = null; pops = []; lastFrame = 0;
  $('stage-msg').className = 'stage-msg';
  showScreen('play');
  renderHud(0);
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(frame);
}

function renderHud(now) {
  const st = game;
  $('hud-score').textContent = st.score.toLocaleString();
  $('hud-level').textContent = String(levelAt(st, now));
  $('hud-combo').textContent = '×' + multiplierFor(st.combo);
  const left = Math.max(0, st.endsAt - now) / 1000;
  $('hud-time').textContent = left.toFixed(1);
  $('timebar-fill').style.width = (100 * elapsedOf(st, now) / st.durationMs) + '%';
}

function finishGame() {
  const st = game;
  st.over = true;
  cancelAnimationFrame(raf);
  const r = result(st);
  let entryName = '';
  // Ask for a name once if this is a new personal best or makes the board.
  const board = readBoard(localStorage);
  const makesBoard = r.score > 0 && (board.length < KEEP || r.score > board[board.length - 1].score);
  if (makesBoard) {
    entryName = window.prompt('New board entry! Name for the wall (14 chars max):', readName(localStorage) || '') || '';
    entryName = entryName.trim().slice(0, 14);
    if (entryName) writeName(localStorage, entryName);
    const res = addScore(localStorage, { name: entryName || 'anon', score: r.score });
    if (res.rank) st.lastEntry = { name: entryName || 'anon', score: r.score, at: Date.now() };
  }
  $('res-score').textContent = r.score.toLocaleString();
  const rank = rankFor(r.score);
  $('res-rank').textContent = rank;
  const [t, s] = RANK_TITLES[rank];
  $('res-rank-title').textContent = t;
  $('res-rank-sub').textContent = s;
  $('res-hits').textContent = String(r.hits);
  $('res-acc').textContent = Math.round(r.accuracy * 100) + '%';
  $('res-combo').textContent = String(r.bestCombo);
  $('res-react').textContent = r.avgReaction == null ? '–' : Math.round(r.avgReaction) + ' ms';
  $('res-gold').textContent = String(r.golds);
  $('res-decoy').textContent = String(r.decoysHit);
  showScreen('result');
  renderBoard();
}

// ---------------------------------------------------------------- drawing
function draw(now) {
  const rect = canvas.getBoundingClientRect();
  const w = rect.width, h = rect.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#0e1129';
  ctx.fillRect(0, 0, w, h);

  // subtle grid
  ctx.strokeStyle = 'rgba(90,110,255,.09)';
  ctx.lineWidth = 1;
  const step = 48;
  for (let x = 0; x < w; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 0; y < h; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

  const t = game.target;
  if (t) {
    const side = Math.min(w, h);
    const radius = t.r * side;
    const cx = t.x * w, cy = t.y * h;
    const age = (now - t.bornAt) / t.ttl;
    const remain = Math.max(0, 1 - age);
    const color = t.kind === 'gold' ? '#ffd166' : t.kind === 'decoy' ? '#ff5c8a' : '#67e8f9';
    const halo = t.kind === 'gold' ? 'rgba(255,209,102,' : t.kind === 'decoy' ? 'rgba(255,92,138,' : 'rgba(103,232,249,';

    ctx.save();
    ctx.shadowColor = color; ctx.shadowBlur = 26;
    ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = halo + '0.13)'; ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = Math.max(2, radius * 0.09);
    ctx.strokeStyle = color; ctx.stroke();

    // countdown ring
    ctx.beginPath();
    ctx.arc(cx, cy, radius - Math.max(3, radius * 0.14), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * remain);
    ctx.strokeStyle = color; ctx.lineWidth = Math.max(2, radius * 0.08); ctx.stroke();

    if (t.kind === 'gold') {
      ctx.fillStyle = '#ffd166'; ctx.font = `700 ${Math.max(12, radius * 0.8)}px ${getComputedStyle(document.body).fontFamily}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('×2', cx, cy + 1);
    } else if (t.kind === 'decoy') {
      ctx.strokeStyle = '#ff5c8a'; ctx.lineWidth = Math.max(2, radius * 0.14);
      const k = radius * 0.34;
      ctx.beginPath(); ctx.moveTo(cx - k, cy - k); ctx.lineTo(cx + k, cy + k); ctx.moveTo(cx + k, cy - k); ctx.lineTo(cx - k, cy + k); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(cx, cy, Math.max(2, radius * 0.22), 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
    }
    ctx.restore();
  }

  // hit pops
  for (const p of pops) {
    const a = 1 - (now - p.at) / 420;
    if (a <= 0) continue;
    ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = p.color;
    ctx.font = `800 ${18 + (1 - a) * 16}px ${getComputedStyle(document.body).fontFamily}`;
    ctx.textAlign = 'center';
    ctx.fillText(p.text, p.x * w, p.y * h - (1 - a) * 40);
    ctx.globalAlpha = 1;
  }
  pops = pops.filter((p) => now - p.at < 450);
}

// ---------------------------------------------------------------- loop
function frame(ts) {
  if (!game || game.over) return;
  const now = ts;
  if (!lastFrame) { lastFrame = ts; }
  resize();

  // spawn a target if none
  if (!game.target) {
    if (!lastTarget || now - lastTarget.at >= spawnGap(game, now)) { spawnTarget(game, now); lastTarget = { at: now }; }
  }
  const expired = expireTarget(game, now);
  if (expired) lastTarget = { at: now };
  if (expired && expired.kind !== 'decoy') beep(160, 120, 'triangle', 0.05);

  renderHud(now);
  draw(now);

  if (isOver(game, now)) { finishGame(); return; }
  raf = requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- input
function onPointerDown(ev) {
  if (!game || game.over || app.dataset.screen !== 'play') return;
  const rect = canvas.getBoundingClientRect();
  const now = performance.now();
  const x = (ev.clientX - rect.left) / rect.width;
  const y = (ev.clientY - rect.top) / rect.height;
  const res = resolveClick(game, x, y, now);
  if (res.hit) {
    const color = res.kind === 'decoy' ? '#ff5c8a' : res.kind === 'gold' ? '#ffd166' : '#67e8f9';
    pops.push({ x, y, at: now, color, text: (res.points > 0 ? '+' : '') + res.points });
    beep(res.kind === 'decoy' ? 90 : res.kind === 'gold' ? 880 : 660, 70, 'sine', 0.07);
    if (res.kind !== 'decoy') $('hud-score').textContent = game.score.toLocaleString();
  }
  lastTarget = { at: now };
  renderHud(now);
}

canvas.addEventListener('pointerdown', onPointerDown);
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && (app.dataset.screen === 'start' || app.dataset.screen === 'result')) { e.preventDefault(); startGame(); }
  if (e.code === 'Escape') $('how-modal').hidden = true;
});
window.addEventListener('resize', resize);

// ---------------------------------------------------------------- wiring
$('play-btn').addEventListener('click', startGame);
$('again-btn').addEventListener('click', startGame);
$('home-btn').addEventListener('click', () => { showScreen('start'); renderBoard(); });
$('how-btn').addEventListener('click', () => { $('how-modal').hidden = false; });
$('how-close').addEventListener('click', () => { $('how-modal').hidden = true; });
$('reset-board').addEventListener('click', () => {
  if (window.confirm('Clear today\'s leaderboard?')) { resetBoard(localStorage); renderBoard(); }
});
$('sound-btn').addEventListener('click', (e) => {
  soundOn = !soundOn;
  e.currentTarget.classList.toggle('off', !soundOn);
  e.currentTarget.setAttribute('aria-pressed', String(soundOn));
});

// platform/UTC-safe "today" label
(function init() {
  const d = new Date();
  $('today-label').textContent = d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
  resize();
  renderBoard();
  showScreen('start');
})();

// Dev hook (used by the automated browser checks in scripts/). Not used by players.
if (new URLSearchParams(location.search).has('debug')) {
  window.__pulse = {
    get state() { return game; },
    start: startGame,
    finish: finishGame,
    resolve: (x, y) => resolveClick(game, x, y, performance.now()),
  };
}
