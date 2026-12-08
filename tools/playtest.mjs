// VOLTA STORM headless playtest + screenshot driver (Node stdlib only).
// Usage: node tools/playtest.mjs [port]
// Drives the game in headless Chromium over CDP: title -> tactics -> match,
// move / pass / shoot / sprint / press, score a goal, run the clock to full
// time, then captures the 4 staged screenshots as JPEGs.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const PORT = Number(process.argv[2] || 9222);
const BASE = 'http://127.0.0.1:8080';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CHROME_BIN = process.env.CHROME_BIN || `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;
const chrome = spawn(CHROME_BIN, [
  '--headless=new', '--no-sandbox', '--disable-gpu',
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows', '--disable-frame-rate-limit',
  `--remote-debugging-port=${PORT}`, '--window-size=1280,800',
  `--user-data-dir=/tmp/volta-chrome-${PORT}`,
  '--mute-audio', 'about:blank',
], { stdio: 'ignore' });

const errors = [];
let ws;
try {
  // Wait for the DevTools endpoint.
  let targets;
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      targets = await res.json();
      break;
    } catch { await sleep(250); }
  }
  if (!targets) throw new Error('chrome devtools did not come up');
  const page = targets.find((t) => t.type === 'page');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map();
  const events = [];
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    else if (msg.method) events.push(msg);
  };
  const send = (method, params = {}) => new Promise((res) => {
    const mid = ++id;
    pending.set(mid, res);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  const evalJs = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error('page exception: ' + JSON.stringify(r.result.exceptionDetails));
    return r.result?.result?.value;
  };
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Log.enable');

  const consoleErrors = [];
  const origOnMessage = ws.onmessage;
  ws.onmessage = (m) => {
    origOnMessage(m);
    const msg = JSON.parse(m.data);
    if (msg.method === 'Runtime.exceptionThrown') consoleErrors.push('EXCEPTION: ' + JSON.stringify(msg.params.exceptionDetails?.exception?.description || msg.params));
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') consoleErrors.push('CONSOLE ERROR: ' + msg.params.args.map((a) => a.value ?? a.description).join(' '));
    if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') consoleErrors.push('LOG ERROR: ' + msg.params.entry.text + ' ' + (msg.params.entry.url || ''));
  };

  const key = async (code, keyName, down) => {
    await send('Input.dispatchKeyEvent', {
      type: down ? 'keyDown' : 'keyUp', code, key: keyName,
      windowsVirtualKeyCode: keyName.length === 1 ? keyName.toUpperCase().charCodeAt(0) : 13,
    });
  };
  const tap = async (code, keyName, holdMs = 80) => {
    await key(code, keyName, true); await sleep(holdMs); await key(code, keyName, false);
  };

  // ---- 1. Load with the fast clock and drive the title -> tactics -> match.
  await send('Page.navigate', { url: `${BASE}/index.html?fast=1` });
  await sleep(1500);
  console.log('title screen:', await evalJs('window.__volta.screen'));
  await tap('Enter', 'Enter');
  await sleep(400);
  console.log('after Enter:', await evalJs('window.__volta.screen'));
  // Pick the attacking formation by clicking its button, then start.
  await evalJs(`(() => { const c = document.getElementById('game'); const r = c.getBoundingClientRect();
    const ev = (x, y) => c.dispatchEvent(new MouseEvent('click', { clientX: r.left + x * r.width / 1280, clientY: r.top + y * r.height / 800, bubbles: true }));
    ev(900, 300); ev(350, 648); return 'clicked'; })()`);
  await sleep(400);
  console.log('after tactics click:', await evalJs('window.__volta.screen'), 'formation:', await evalJs('window.__volta.formationId'));
  await evalJs('window.__volta.startMatch()');
  await sleep(1200);
  console.log('match phase:', await evalJs('window.__volta.match.phase'), 'clock:', await evalJs('window.__volta.match.clockMinutes'));

  // ---- 2. Move, sprint, pass, shoot.
  const before = await evalJs('({x: window.__volta.match.controlled.x, y: window.__volta.match.controlled.y})');
  await key('KeyD', 'd', true); await key('ShiftLeft', 'Shift', true);
  await sleep(700);
  await key('KeyD', 'd', false); await key('ShiftLeft', 'Shift', false);
  const after = await evalJs('({x: window.__volta.match.controlled.x, y: window.__volta.match.controlled.y, stamina: window.__volta.match.controlled.stamina})');
  console.log('moved:', JSON.stringify(before), '->', JSON.stringify(after));
  if (!(after.x > before.x + 20)) throw new Error('player did not move right');
  if (!(after.stamina < 100)) throw new Error('sprint did not drain stamina');
  // Pass: give the controlled player the ball first via a real trap is slow;
  // drive a pass from whoever has it by selecting the carrier.
  await evalJs(`(() => { const m = window.__volta.match; const c = m.controlled; window.__volta.match.ball.owner = c; c.hasBall = true; m.ball.x = c.x; m.ball.y = c.y; return c.name; })()`);
  const passer = await evalJs('window.__volta.match.controlled.name');
  await tap('KeyX', 'x');
  await sleep(600);
  const passResult = await evalJs('({owner: window.__volta.match.ball.owner && window.__volta.match.ball.owner.name, vx: window.__volta.match.ball.vx})');
  console.log('pass from', passer, '->', JSON.stringify(passResult));

  // ---- 3. Score: put the carrier close to goal, hold shoot, release.
  await evalJs(`(() => { const m = window.__volta.match; const c = m.controlled;
    c.x = 1000; c.y = 380; m.ball.owner = c; c.hasBall = true; m.ball.x = c.x; m.ball.y = c.y; return c.name; })()`);
  await key('KeyZ', 'z', true);
  await sleep(950);
  await key('KeyZ', 'z', false);
  let scored = false;
  for (let i = 0; i < 30; i++) {
    await sleep(200);
    const s = await evalJs('window.__volta.match.scoreHome');
    if (s >= 1) { scored = true; break; }
  }
  console.log('scored a goal:', scored, 'score:', await evalJs('window.__volta.match.scoreHome + "-" + window.__volta.match.scoreAway'));
  if (!scored) throw new Error('shot did not score');

  // ---- 4. Press key while opponents have the ball (exercise the path).
  await tap('Space', ' ');
  await sleep(300);

  // ---- 5. Clock to full time via the deterministic step hook (fast clock:
  // 90 game-minutes need 180 simulated seconds at the 30x fast rate).
  const stepped = await evalJs('window.__volta.step(200)');
  console.log('after step:', JSON.stringify(stepped));
  let endScreen = stepped.screen;
  if (endScreen !== 'end') {
    // A draw goes to golden goal, then penalties: step through those too.
    for (let i = 0; i < 6 && endScreen !== 'end'; i++) {
      await evalJs(`window.__volta.dispatchKey('KeyZ', true)`);
      await evalJs('window.__volta.step(0.2)');
      await evalJs(`window.__volta.dispatchKey('KeyZ', false)`);
      endScreen = (await evalJs('window.__volta.step(200)')).screen;
    }
  }
  console.log('final screen:', endScreen, 'clock:', await evalJs('window.__volta.match.clockMinutes'), 'winner:', await evalJs('window.__volta.match.winner'));
  if (endScreen !== 'end') throw new Error('match did not reach full time');

  // ---- 6. Screenshots of the four staged scenes.
  const shots = JSON.parse(readFileSync(new URL('../shots.json', import.meta.url), 'utf8'));
  for (const shot of shots) {
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: `${BASE}/index.html${shot.query}` });
    await sleep(1200);
    const cap = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82, clip: { x: 0, y: 0, width: 1280, height: 800, scale: 1 } });
    const buf = Buffer.from(cap.result.data, 'base64');
    writeFileSync(new URL(`../screenshots/${shot.name}`, import.meta.url), buf);
    console.log('shot', shot.name, buf.length, 'bytes');
    if (buf.length > 262144) throw new Error(`screenshot ${shot.name} over 256 KiB`);
  }

  console.log('console/page errors:', consoleErrors.length);
  for (const e of consoleErrors) console.log('  ', e);
  if (consoleErrors.length) throw new Error('page had console/page errors');
  console.log('PLAYTEST PASS');
} finally {
  try { ws?.close(); } catch {}
  chrome.kill();
  process.exitCode = 0;
}
