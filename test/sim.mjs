// End-to-end simulation: boots the real server, then drives a full room of
// simulated phones through lobby -> round -> results -> rematch over WebSockets.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import WebSocket from 'ws';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 4100 + Math.floor(Math.random() * 500);
const PLAYERS = Number(process.env.SIM_PLAYERS || 40);
const GAME_MS = 2500;
const COUNTDOWN_MS = 300;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = spawn(process.execPath, ['server.js'], {
  cwd: root, env: { ...process.env, PORT: String(PORT), GAME_MS: String(GAME_MS), COUNTDOWN_MS: String(COUNTDOWN_MS), OPENAI_API_KEY: '', LLM_API_KEY: '', TRUSTEDROUTER_API_KEY: '' },
  stdio: ['ignore', 'pipe', 'inherit'],
});
await new Promise((resolve, reject) => {
  server.stdout.on('data', (d) => { if (String(d).includes('listening')) resolve(); });
  server.on('exit', (c) => reject(new Error(`server exited early (${c})`)));
});

let passed = 0;
const ok = (name) => { passed += 1; console.log(`  ok  ${name}`); };

function client(name) {
  const ws = new WebSocket(`ws://localhost:${PORT}/ws`);
  const c = { name, ws, last: {}, orbs: new Map(), seats: [], pid: null, popsWon: 0, ptsWon: 0, splatsGot: 0, tagsMade: 0, speed: 25 + Math.random() * 90 };
  ws.on('message', (raw) => {
    const m = JSON.parse(raw.toString());
    c.last[m.t] = m;
    if (m.t === 'joined') c.pid = m.pid;
    if (m.t === 'go') { c.orbs = new Map(m.targets.map((t) => [t.id, t])); c.seats = m.seats; c.popsWon = 0; c.ptsWon = 0; c.tagsMade = 0; c.splatsGot = 0; play(c, m); }
    if (m.t === 'pop') { c.orbs.delete(m.id); c.orbs.set(m.add.id, m.add); if (m.by === c.pid) { c.popsWon += 1; c.ptsWon += m.pts; } }
    if (m.t === 'splat') c.splatsGot += 1;
    if (m.t === 'tagged') { c.tagsMade += 1; c.ptsWon += m.pts; }
  });
  c.send = (m) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); };
  c.ready = new Promise((r) => ws.on('open', r));
  c.wait = async (t, ms = 4000) => { const end = Date.now() + ms; while (!c.last[t]) { if (Date.now() > end) throw new Error(`${name} timed out waiting for ${t}`); await sleep(15); } return c.last[t]; };
  return c;
}

// A simulated phone: shoots a random live orb, sometimes another player, sometimes misses.
async function play(c, go) {
  await sleep(go.in + 20);
  const end = Date.now() + go.dur - 300;
  while (Date.now() < end && c.ws.readyState === 1) {
    const roll = Math.random();
    if (roll < 0.7 && c.orbs.size) {
      const ids = [...c.orbs.keys()];
      c.send({ t: 'hit', id: ids[Math.floor(Math.random() * ids.length)] });
    } else if (roll < 0.85 && c.seats.length > 1) {
      const other = c.seats.filter((s) => s.id !== c.pid);
      c.send({ t: 'tag', id: other[Math.floor(Math.random() * other.length)].id });
    } else {
      c.send({ t: 'miss' });
    }
    await sleep(c.speed);
  }
}

try {
  // --- http surface
  const health = await (await fetch(`http://localhost:${PORT}/healthz`)).json();
  assert.equal(health.ok, true); ok('GET /healthz');
  const page = await fetch(`http://localhost:${PORT}/`);
  assert.equal(page.status, 200); assert.match(await page.text(), /Pinkout/); ok('GET / serves the app');
  const three = await fetch(`http://localhost:${PORT}/vendor/three.module.js`, { headers: { 'accept-encoding': 'gzip' } });
  assert.equal(three.status, 200); assert.equal(three.headers.get('content-encoding'), 'gzip'); ok('three.js is served locally and gzipped');
  const qr = await fetch(`http://localhost:${PORT}/qr.svg?u=${encodeURIComponent('https://example.com/?r=ABCD')}`);
  assert.equal(qr.status, 200); assert.match(await qr.text(), /<svg/); ok('GET /qr.svg renders a QR code');
  assert.equal((await fetch(`http://localhost:${PORT}/../server.js`)).status, 404); ok('static server does not leak files outside public/');

  // --- lobby
  const host = client('Host');
  await host.ready;
  host.send({ t: 'create', name: 'Host', av: '🦩' });
  const joined = await host.wait('joined');
  assert.match(joined.code, /^[A-Z]{4}$/); assert.equal(joined.hostId, joined.pid); ok(`host created room ${joined.code}`);

  const others = [];
  for (let i = 1; i < PLAYERS; i++) others.push(client(`P${i}`));
  await Promise.all(others.map((c) => c.ready));
  for (const c of others) c.send({ t: 'join', code: joined.code.toLowerCase(), name: c.name, av: '🌸' });
  await Promise.all(others.map((c) => c.wait('joined')));
  await sleep(150);
  assert.equal(host.last.roster.n, PLAYERS); ok(`${PLAYERS} phones in the lobby, roster broadcast to host`);

  const stray = client('Stray'); await stray.ready;
  stray.send({ t: 'join', code: 'ZZZZ', name: 'x', av: 'x' });
  assert.equal((await stray.wait('err')).code, 'noroom'); ok('joining an unknown room returns a clear error');
  stray.ws.close();

  others[0].send({ t: 'start' });
  await sleep(120);
  assert.equal(host.last.go, undefined); ok('non-host cannot start the round');

  host.send({ t: 'addbot' }); host.send({ t: 'addbot' }); host.send({ t: 'delbot' });
  await sleep(120);
  assert.equal(host.last.roster.n, PLAYERS + 1); ok('host can add and remove bots');

  // --- round 1
  const all = [host, ...others];
  host.send({ t: 'start' });
  const go = await host.wait('go');
  assert.ok(go.targets.length >= 9 && go.targets.length <= 36); assert.equal(go.n, PLAYERS + 1); assert.equal(go.seats.length, PLAYERS + 1);
  ok(`round starts with ${go.targets.length} shared orbs and ${go.n} seats`);
  await Promise.all(others.map((c) => c.wait('go')));
  const seatsSeen = new Set(all.map((c) => c.last.go.seat));
  assert.equal(seatsSeen.size, PLAYERS); ok('every phone got its own seat in the arena');

  // late joiner + reconnect mid-round
  await sleep(COUNTDOWN_MS + 500);
  const late = client('Late'); await late.ready;
  late.send({ t: 'join', code: joined.code, name: 'Late', av: '🍓' });
  await late.wait('wait'); ok('late joiner is parked until the next round');
  assert.ok(host.last.lb && host.last.lb.top.length > 0 && host.last.lb.rank > 0); ok('live leaderboard ticks during the round');

  const flaky = others[3];
  const flakyPid = flaky.pid;
  flaky.ws.close();
  await sleep(150);
  const back = client('P3-back'); await back.ready;
  back.send({ t: 'join', code: joined.code, pid: flakyPid, name: 'P3', av: '🌸' });
  const resume = await back.wait('go');
  assert.equal(resume.resume, true); assert.ok(resume.targets.length > 0); ok('dropped phone reconnects and resumes mid-round');

  const stable = all.filter((c) => c !== flaky);
  const overs = await Promise.all(stable.map((c) => c.wait('over', GAME_MS + 4000)));
  ok('every phone got final results');
  const o = host.last.over;
  for (let i = 1; i < o.top.length; i++) assert.ok(o.top[i - 1].score >= o.top[i].score);
  ok('standings are sorted by score');
  let agree = 0;
  for (const c of stable) if (c.last.over.you.score === c.ptsWon) agree += 1;
  assert.equal(agree, stable.length); ok(`server scores equal the points each phone was awarded (${agree}/${stable.length})`);
  const ranks = overs.map((m) => m.you.rank).sort((a, b) => a - b);
  assert.equal(new Set(ranks).size, ranks.length); ok('every player has a unique rank');
  const pops = stable.reduce((s, c) => s + c.popsWon, 0);
  assert.ok(pops > 20); ok(`orbs are contested: ${pops} awarded, each to exactly one player`);
  const tags = stable.reduce((s, c) => s + c.tagsMade, 0), splats = stable.reduce((s, c) => s + c.splatsGot, 0);
  assert.ok(tags > 0 && splats > 0); ok(`player splats delivered (${tags} made, ${splats} received by humans)`);
  assert.ok(overs.every((m) => m.you.splats <= 2)); ok('shields limit how often one player can be splatted');
  assert.ok(o.caster && o.caster.length > 10); ok('shoutcaster line present without any API key');
  assert.equal(late.last.over.you, null); ok('late joiner sees results but is not ranked');

  // --- rematch + host migration
  for (const c of all) delete c.last.go;
  host.send({ t: 'start' });
  await others[0].wait('go'); await late.wait('go'); ok('instant rematch starts for everyone, including the late joiner');
  await Promise.all([host, others[0], late].map((c) => { delete c.last.over; return c.wait('over', GAME_MS + 4000); }));
  assert.equal(late.last.over.round, 2); assert.ok(late.last.over.you.rank > 0); ok('round 2 completes and ranks the late joiner');

  host.send({ t: 'lobby' });
  await sleep(120);
  assert.equal(others[0].last.roster.state, 'lobby'); ok('host can send the room back to the lobby');
  host.send({ t: 'leave' });
  await sleep(200);
  const newHost = others[0].last.roster.hostId;
  assert.ok(newHost && newHost !== joined.pid); ok('host leaving hands the room to another player');

  // --- solo vs bots
  const solo = client('Solo'); await solo.ready;
  solo.send({ t: 'create', name: 'Solo', av: '🦄', solo: true });
  await solo.wait('go');
  const soloOver = await solo.wait('over', GAME_MS + 4000);
  assert.equal(soloOver.n, 6); assert.ok(soloOver.top.some((p) => p.bot && p.score > 0)); ok('solo mode puts you against 5 bots that actually score');

  for (const c of [...all, late, back, solo]) try { c.ws.close(); } catch {}
  console.log(`\n${passed} checks passed with ${PLAYERS} simulated phones.`);
  server.kill();
  process.exit(0);
} catch (err) {
  console.error('\nFAILED:', err.message);
  server.kill();
  process.exit(1);
}
