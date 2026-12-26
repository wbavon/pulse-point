// Drives headless Chrome over CDP and plays one full run. See docs/BROWSER-TEST.md.
// Usage: node scripts/browser-check.mjs   (server on :4173, Chrome on :9333)
const inpage = "(async () => {\n  const sleep = (ms) => new Promise(r => setTimeout(r, ms));\n  window.prompt = () => 'Tester';\n  const app = document.getElementById('app');\n  if (app.dataset.screen !== 'start') { location.reload(); await sleep(1500); }\n  document.getElementById('play-btn').click();\n  await sleep(200);\n  const canvas = document.getElementById('stage');\n  let clicks = 0, seen = new Set();\n  for (let i = 0; i < 300; i++) {\n    if (app.dataset.screen === 'result') break;\n    const g = window.__pulse.state;\n    const t = g && g.target;\n    if (t && !seen.has(t.id) && t.kind !== 'decoy') {\n      seen.add(t.id);\n      const r = canvas.getBoundingClientRect();\n      const ev = new PointerEvent('pointerdown', { bubbles: true, clientX: r.left + t.x * r.width, clientY: r.top + t.y * r.height, pointerId: 1, isPrimary: true });\n      canvas.dispatchEvent(ev);\n      clicks++;\n    }\n    await sleep(40);\n  }\n  const out = { clicks, screen: app.dataset.screen,\n    score: document.getElementById('res-score').textContent,\n    rank: document.getElementById('res-rank').textContent,\n    hits: document.getElementById('res-hits').textContent,\n    acc: document.getElementById('res-acc').textContent,\n    combo: document.getElementById('res-combo').textContent,\n    react: document.getElementById('res-react').textContent,\n    board: [...document.querySelectorAll('#leaderboard-result li')].map(li => li.innerText.replace(/\\n/g, ' ')) };\n  return JSON.stringify(out);\n})()";
const list = await (await fetch('http://127.0.0.1:9333/json/list')).json();
const target = list.find((t) => t.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
let id = 0; const pending = new Map();
ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
await new Promise((res) => ws.addEventListener('open', res));
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Page.enable'); await send('Runtime.enable');
await send('Page.navigate', { url: 'http://127.0.0.1:4173/?debug=1&secs=6' });
await new Promise((res) => setTimeout(res, 2000));
const out = await send('Runtime.evaluate', { expression: inpage, awaitPromise: true, returnByValue: true });
const result = JSON.parse(out.result?.result?.value || '{}');
console.log('browser-check:', result);
if (result.screen !== 'result' || !result.hits || Number(result.hits) < 1) process.exitCode = 1;
ws.close(); process.exit(process.exitCode || 0);
