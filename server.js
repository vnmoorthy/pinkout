// Pinkout server: static files + QR codes + authoritative realtime game rooms.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import zlib from 'node:zlib';
import { WebSocketServer } from 'ws';
import QRCode from 'qrcode';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
try { process.loadEnvFile(path.join(__dirname, '.env')); } catch { /* no .env is fine */ }

const PORT = Number(process.env.PORT || 3000);
const GAME_MS = Number(process.env.GAME_MS || 45000);
const COUNTDOWN_MS = Number(process.env.COUNTDOWN_MS || 3600);
const MAX_PLAYERS = 500;
const MAX_BOTS = 8;
const SOLO_BOTS = 5;
const TRUE_PINK = [255, 186, 255]; // #FFBAFF, the tile everyone is hunting for
const PUBLIC_DIR = path.join(__dirname, 'public');

/* ------------------------------------------------------------------- rooms */

const rooms = new Map();
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const BOT_NAMES = ['Blushbot', 'Rosé 9000', 'Fuchsia.exe', 'Magenta Max', 'Bubblegum AI', 'Flamingo-3', 'Peony Prime', 'Pinky Bot'];

function newCode() {
  for (;;) {
    let code = '';
    for (let i = 0; i < 4; i++) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    if (!rooms.has(code)) return code;
  }
}

function cleanName(raw) {
  const s = String(raw ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 16);
  return s || 'Pink Player';
}
function cleanAvatar(raw) {
  const s = String(raw ?? '').trim();
  return s && [...s].length <= 4 ? s : '🩷';
}

function newPlayer({ name, av, ws = null, bot = false }) {
  return {
    id: randomUUID().slice(0, 8), name: cleanName(name), av: cleanAvatar(av), ws, bot,
    connected: true, playing: false, joinedAt: Date.now(),
    score: 0, streak: 0, best: 0, hits: 0, misses: 0, tags: 0, splats: 0, seat: 0, stunUntil: 0, shieldUntil: 0,
    nextAt: 0, skill: 0, acc: 0, drop: null,
  };
}

function createRoom() {
  const room = {
    code: newCode(), hostId: null, players: new Map(), state: 'lobby', round: 0,
    targets: new Map(), tid: 0, seats: [], nSeats: 0, startsAt: 0, endsAt: 0, timers: [], caster: '', createdAt: Date.now(),
  };
  rooms.set(room.code, room);
  return room;
}

const humans = (room) => [...room.players.values()].filter((p) => !p.bot);
const bots = (room) => [...room.players.values()].filter((p) => p.bot);

function send(p, msg) {
  if (p.ws && p.ws.readyState === 1) p.ws.send(JSON.stringify(msg));
}
function broadcast(room, msg) {
  const raw = JSON.stringify(msg);
  for (const p of room.players.values()) if (p.ws && p.ws.readyState === 1) p.ws.send(raw);
}

function rosterMsg(room) {
  const all = [...room.players.values()].filter((p) => p.connected);
  return {
    t: 'roster', code: room.code, state: room.state, hostId: room.hostId, n: all.length,
    players: all.slice(-60).map((p) => ({ id: p.id, name: p.name, av: p.av, bot: p.bot })),
  };
}
const sendRoster = (room) => broadcast(room, rosterMsg(room));

function addBot(room) {
  if (bots(room).length >= MAX_BOTS) return null;
  const used = new Set(bots(room).map((b) => b.name));
  const name = BOT_NAMES.find((n) => !used.has(n)) || 'Pinky Bot';
  const bot = newPlayer({ name, av: '🤖', bot: true });
  bot.skill = 1300 + Math.random() * 1500;  // ms between a bot's shots
  bot.acc = 0.76 + Math.random() * 0.14;
  room.players.set(bot.id, bot);
  return bot;
}

function clearTimers(room) {
  for (const t of room.timers) { clearTimeout(t); clearInterval(t); }
  room.timers = [];
}

function removePlayer(room, p) {
  clearTimeout(p.drop);
  room.players.delete(p.id);
  if (humans(room).length === 0) {
    clearTimers(room);
    rooms.delete(room.code);
    return;
  }
  if (room.hostId === p.id) {
    const next = humans(room).find((h) => h.connected) || humans(room)[0];
    room.hostId = next.id;
  }
  sendRoster(room);
}

/* -------------------------------------------------------------------- game */

// Orbs float inside the arena; everyone shares the same set, first hit wins it.
function makeTarget(room) {
  room.tid += 1;
  const gold = Math.random() < 0.15;
  return {
    id: room.tid, k: gold ? 1 : 0,
    a: +(Math.random() * Math.PI * 2).toFixed(3),
    r: +(Math.sqrt(Math.random()) * 9).toFixed(2),
    y: +(1.3 + Math.random() * 6).toFixed(2),
  };
}

function ranked(room) {
  return [...room.players.values()]
    .filter((p) => p.playing)
    .sort((a, b) => b.score - a.score || b.hits - a.hits || a.joinedAt - b.joinedAt);
}
const row = (p) => ({ id: p.id, name: p.name, av: p.av, score: p.score });

function goMsg(room, p, resume = false) {
  const now = Date.now();
  return {
    t: 'go', resume, round: room.round,
    in: resume ? Math.max(0, room.startsAt - now) : COUNTDOWN_MS,
    dur: resume ? Math.max(0, room.endsAt - Math.max(now, room.startsAt)) : GAME_MS,
    targets: [...room.targets.values()], seats: room.seats, n: room.nSeats,
    seat: p.seat, score: p.score, tags: p.tags,
  };
}

function startGame(room) {
  clearTimers(room);
  room.round += 1;
  room.state = 'playing';
  room.caster = '';
  const now = Date.now();
  room.startsAt = now + COUNTDOWN_MS;
  room.endsAt = room.startsAt + GAME_MS;
  const playing = [...room.players.values()].filter((p) => p.connected);
  for (const p of room.players.values()) p.playing = false;
  playing.forEach((p, i) => {
    Object.assign(p, { playing: true, seat: i, score: 0, streak: 0, best: 0, hits: 0, misses: 0, tags: 0, splats: 0, stunUntil: 0, shieldUntil: 0 });
    if (p.bot) p.nextAt = room.startsAt + p.skill * (0.6 + Math.random() * 0.8);
  });
  room.nSeats = playing.length;
  room.seats = playing.slice(0, 150).map((p) => ({ id: p.id, name: p.name, av: p.av, bot: p.bot }));
  room.targets = new Map();
  room.tid = 0;
  const count = Math.min(36, 8 + playing.length);
  for (let i = 0; i < count; i++) { const t = makeTarget(room); room.targets.set(t.id, t); }
  for (const p of humans(room)) if (p.playing) send(p, goMsg(room, p));
  sendRoster(room);
  room.timers.push(setInterval(() => sendLeaderboard(room), 400));
  room.timers.push(setInterval(() => stepBots(room), 150));
  room.timers.push(setTimeout(() => endGame(room), COUNTDOWN_MS + GAME_MS + 350));
}

function live(room, p) {
  const now = Date.now();
  return room.state === 'playing' && p.playing && now >= room.startsAt - 250 && now <= room.endsAt + 250 && now >= p.stunUntil;
}

// A player splats an orb. First valid hit takes it; a fresh orb spawns for everyone.
function popTarget(room, p, id) {
  const t = room.targets.get(id);
  if (!t) return false;
  room.targets.delete(id);
  p.hits += 1;
  p.streak += 1;
  p.best = Math.max(p.best, p.streak);
  const pts = (t.k ? 300 : 100) + 10 * Math.min(p.streak - 1, 10);
  p.score += pts;
  const add = makeTarget(room);
  room.targets.set(add.id, add);
  broadcast(room, { t: 'pop', id, by: p.id, pts, add });
  return true;
}

// A player splats another player: +150, victim is blinded 1.5s then shielded for a bit.
function tagPlayer(room, p, victimId) {
  const v = room.players.get(victimId);
  const now = Date.now();
  if (!v || v === p || !v.playing) return false;
  if (now < v.shieldUntil) { send(p, { t: 'shielded', to: v.name }); return false; }
  v.stunUntil = now + 1500;
  v.shieldUntil = now + 5000;
  v.splats += 1;
  v.streak = 0;
  if (v.bot) v.nextAt = Math.max(v.nextAt, now + 1800);
  p.tags += 1;
  p.score += 150;
  send(v, { t: 'splat', from: p.name, av: p.av });
  send(p, { t: 'tagged', to: v.name, av: v.av, pts: 150 });
  broadcast(room, { t: 'fx', by: p.id, on: v.id });
  return true;
}

function onShot(room, p, m) {
  if (!live(room, p)) return;
  if (m.t === 'hit') popTarget(room, p, m.id);
  else if (m.t === 'tag') tagPlayer(room, p, String(m.id));
  else { p.streak = 0; p.misses += 1; }
}

function stepBots(room) {
  const now = Date.now();
  if (room.state !== 'playing' || now < room.startsAt || now > room.endsAt) return;
  for (const b of bots(room)) {
    if (!b.playing || now < b.nextAt || now < b.stunUntil) continue;
    const roll = Math.random();
    if (roll < 0.7) {
      const ids = [...room.targets.keys()];
      popTarget(room, b, ids[Math.floor(Math.random() * ids.length)]);
    } else if (roll < 0.83) {
      const others = [...room.players.values()].filter((x) => x.playing && x !== b);
      if (others.length) tagPlayer(room, b, others[Math.floor(Math.random() * others.length)].id);
    } else {
      b.streak = 0; b.misses += 1;
    }
    b.nextAt = now + b.skill * (0.6 + Math.random() * 0.8);
  }
}

function sendLeaderboard(room) {
  if (room.state !== 'playing') return;
  const list = ranked(room);
  const top = list.slice(0, 5).map(row);
  const rankOf = new Map(list.map((p, i) => [p.id, i + 1]));
  const left = Math.max(0, room.endsAt - Date.now());
  for (const p of humans(room)) {
    send(p, { t: 'lb', top, n: list.length, rank: rankOf.get(p.id) || 0, score: p.score, tags: p.tags, left });
  }
}

function overMsg(room, p, list) {
  const rank = list.indexOf(p) + 1;
  return {
    t: 'over', round: room.round, n: list.length, caster: room.caster,
    fact: room.fact || null, poster: room.poster || null,
    top: list.slice(0, 20).map((x) => ({ ...row(x), hits: x.hits, tags: x.tags, bot: x.bot })),
    you: p.playing
      ? { rank, score: p.score, hits: p.hits, misses: p.misses, best: p.best, tags: p.tags, splats: p.splats }
      : null,
  };
}

function endGame(room) {
  if (room.state !== 'playing') return;
  clearTimers(room);
  room.state = 'results';
  const list = ranked(room);
  room.caster = cannedCaster(list);
  room.fact = null;
  room.poster = null;
  for (const p of humans(room)) send(p, overMsg(room, p, list));
  sendRoster(room);
  const round = room.round;
  const still = () => room.round === round && room.state === 'results';
  aiCaster(list).then((text) => {
    if (!text || !still()) return;
    room.caster = text;
    broadcast(room, { t: 'caster', text, ai: true });
  }).catch(() => {});
  // Context.dev: a live web fact about pink lands on the results screen.
  pinkFact().then((fact) => {
    if (!fact || !still()) return;
    room.fact = fact;
    broadcast(room, { t: 'fact', ...fact });
  }).catch(() => {});
  // Runware: a victory poster of the winner (needs RUNWARE_API_KEY).
  victoryPoster(list[0]).then((poster) => {
    if (!poster || !still()) return;
    room.poster = poster;
    broadcast(room, { t: 'poster', ...poster });
  }).catch(() => {});
}

/* ------------------------------------------------------------ AI shoutcast */

function cannedCaster(list) {
  const w = list[0];
  if (!w) return 'Nobody played. The pink remains undefeated.';
  const second = list[1];
  const lines = [
    `${w.name} painted the whole room pink: ${w.hits} orbs popped and ${w.tags} people splatted.`,
    `${w.name} is the pinkest menace in the room. ${w.score} points and nobody was safe.`,
    `Somebody take the blaster away from ${w.name}. ${w.hits} orbs, ${w.tags} splats, zero mercy.`,
  ];
  let line = lines[Math.floor(Math.random() * lines.length)];
  if (second && w.score - second.score <= 200) line += ` ${second.name} was one splat away. Rematch?`;
  return line;
}

function llmConfig() {
  const env = process.env;
  if (env.LLM_BASE_URL && env.LLM_API_KEY) return { base: env.LLM_BASE_URL, key: env.LLM_API_KEY, model: env.LLM_MODEL || 'gpt-4o-mini' };
  if (env.OPENAI_API_KEY) return { base: 'https://api.openai.com/v1', key: env.OPENAI_API_KEY, model: env.OPENAI_MODEL || 'gpt-4o-mini' };
  if (env.TRUSTEDROUTER_API_KEY && env.TRUSTEDROUTER_BASE_URL) return { base: env.TRUSTEDROUTER_BASE_URL, key: env.TRUSTEDROUTER_API_KEY, model: env.TRUSTEDROUTER_MODEL || 'gpt-4o-mini' };
  return null;
}

// Optional: an LLM writes the post-game shoutcast. Without a key the canned line stays.
async function aiCaster(list) {
  const cfg = llmConfig();
  if (!cfg || list.length === 0) return null;
  const facts = list.slice(0, 5).map((p, i) => `#${i + 1} ${p.name}: ${p.score} pts, ${p.hits} orbs popped, ${p.tags} players splatted, got splatted ${p.splats} times, ${p.misses} missed shots`).join('\n');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 7000);
  try {
    const res = await fetch(`${cfg.base.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST', signal: ctrl.signal,
      headers: { 'content-type': 'application/json', authorization: `Bearer ${cfg.key}` },
      body: JSON.stringify({
        model: cfg.model, max_tokens: 90, temperature: 1,
        messages: [
          { role: 'system', content: 'You are the hype shoutcaster for Pinkout, a first-person paint brawl where a whole room of people stand in a pink 3D arena, physically turn with their phones to aim, and splat floating orbs and each other with pink paint. Write ONE or TWO short, funny, warm sentences (max 35 words) celebrating the winner and lightly teasing one other player by name. No hashtags, no emojis, no quotes.' },
          { role: 'user', content: `${list.length} players. Final standings:\n${facts}` },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content?.trim();
    return text ? text.slice(0, 280) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/* ------------------------------------------------- Context.dev + Runware */

function sponsors() {
  return {
    openai: Boolean(llmConfig()),
    context: true, // Context.dev search works keyless; a key just raises the limits
    runware: Boolean(process.env.RUNWARE_API_KEY),
  };
}

// Live web fact via Context.dev. Works with no key (rate-limited); uses a key when present.
async function pinkFact() {
  const queries = [
    'fun facts about the color pink',
    'why is pink named after a flower',
    'interesting history of the colour pink',
    'pink color psychology fun fact',
  ];
  const query = queries[Math.floor(Math.random() * queries.length)];
  const headers = { 'content-type': 'application/json' };
  if (process.env.CONTEXT_DEV_API_KEY) headers.authorization = `Bearer ${process.env.CONTEXT_DEV_API_KEY}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 6000);
  try {
    const res = await fetch('https://api.context.dev/v1/web/search', {
      method: 'POST', signal: ctrl.signal, headers,
      body: JSON.stringify({ query, numResults: 4 }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const hits = (data.results || []).filter((r) => r.description && r.title);
    if (!hits.length) return null;
    const hit = hits[Math.floor(Math.random() * Math.min(3, hits.length))];
    let text = String(hit.description).replace(/\s+/g, ' ').trim();
    if (text.length > 160) text = `${text.slice(0, 157).replace(/\s+\S*$/, '')}…`;
    return { text, title: String(hit.title || 'Pink fact').slice(0, 80), url: hit.url || '', via: 'context.dev' };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// Victory poster of the winner via Runware. Needs RUNWARE_API_KEY; otherwise skipped.
async function victoryPoster(winner) {
  const key = process.env.RUNWARE_API_KEY;
  if (!key || !winner) return null;
  const taskUUID = randomUUID();
  const prompt = [
    `Victory poster for a neon pink party game called Pinkout.`,
    `Bold comic title "${winner.name} WINS" at the top.`,
    `A cute ${winner.av || 'flamingo'} avatar holding a paint blaster, covered in hot pink paint splatters.`,
    `Background is soft pink #FFBAFF with a plum #3B0A45 border, playful low-poly 3D look, no logos, no watermark.`,
  ].join(' ');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch('https://api.runware.ai/v1', {
      method: 'POST', signal: ctrl.signal,
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify([{
        taskType: 'imageInference',
        taskUUID,
        model: process.env.RUNWARE_MODEL || 'runware:100@1',
        positivePrompt: prompt,
        width: 512,
        height: 512,
        numberResults: 1,
        outputType: 'URL',
        outputFormat: 'JPG',
      }]),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const img = (data.data || []).find((d) => d.imageURL);
    if (!img?.imageURL) return null;
    return { url: img.imageURL, name: winner.name, via: 'runware' };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/* --------------------------------------------------------------- websocket */

function attach(room, p, ws) {
  ws.room = room;
  ws.player = p;
  send(p, { t: 'joined', code: room.code, pid: p.id, state: room.state, hostId: room.hostId });
}

function handle(ws, m) {
  const room = ws.room;
  const p = ws.player;

  if (m.t === 'create') {
    if (room) return;
    const r = createRoom();
    const me = newPlayer({ name: m.name, av: m.av, ws });
    r.players.set(me.id, me);
    r.hostId = me.id;
    attach(r, me, ws);
    if (m.solo) {
      for (let i = 0; i < SOLO_BOTS; i++) addBot(r);
      startGame(r);
    } else {
      sendRoster(r);
    }
    return;
  }

  if (m.t === 'join') {
    if (room) return;
    const r = rooms.get(String(m.code || '').toUpperCase().trim());
    if (!r) return ws.send(JSON.stringify({ t: 'err', code: 'noroom', msg: 'That room does not exist (or has ended).' }));
    const old = m.pid && r.players.get(m.pid);
    if (old && !old.bot) {                       // reconnect
      clearTimeout(old.drop);
      if (old.ws && old.ws !== ws) { old.ws.room = null; old.ws.player = null; try { old.ws.close(); } catch {} }
      old.ws = ws;
      old.connected = true;
      attach(r, old, ws);
      sendRoster(r);
      if (r.state === 'playing' && old.playing) {
        send(old, goMsg(r, old, true));
      } else if (r.state === 'playing') {
        send(old, { t: 'wait', left: Math.max(0, r.endsAt - Date.now()) });
      } else if (r.state === 'results') {
        send(old, overMsg(r, old, ranked(r)));
      }
      return;
    }
    if (r.players.size >= MAX_PLAYERS) return ws.send(JSON.stringify({ t: 'err', code: 'full', msg: 'This room is full.' }));
    const me = newPlayer({ name: m.name, av: m.av, ws });
    r.players.set(me.id, me);
    attach(r, me, ws);
    sendRoster(r);
    if (r.state === 'playing') send(me, { t: 'wait', left: Math.max(0, r.endsAt - Date.now()) });
    if (r.state === 'results') send(me, overMsg(r, me, ranked(r)));
    return;
  }

  if (!room || !p) return;
  const isHost = room.hostId === p.id;

  switch (m.t) {
    case 'hit': case 'tag': case 'miss': onShot(room, p, m); break;
    case 'start': if (isHost && room.state !== 'playing') startGame(room); break;
    case 'lobby': if (isHost && room.state === 'results') { room.state = 'lobby'; sendRoster(room); } break;
    case 'addbot': if (isHost && room.state !== 'playing' && addBot(room)) sendRoster(room); break;
    case 'delbot': {
      const b = bots(room).pop();
      if (isHost && room.state !== 'playing' && b) { room.players.delete(b.id); sendRoster(room); }
      break;
    }
    case 'profile': p.name = cleanName(m.name); p.av = cleanAvatar(m.av); sendRoster(room); break;
    case 'leave': ws.room = null; ws.player = null; removePlayer(room, p); send({ ws }, { t: 'left' }); break;
    default: break;
  }
}

/* -------------------------------------------------------------------- http */

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.mp4': 'video/mp4',
};

const gzCache = new Map();

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');

    if (url.pathname === '/healthz') {
      let players = 0;
      for (const r of rooms.values()) players += humans(r).length;
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      return res.end(JSON.stringify({ ok: true, rooms: rooms.size, players, sponsors: sponsors(), uptime: Math.round(process.uptime()) }));
    }

    if (url.pathname === '/qr.svg') {
      const text = (url.searchParams.get('u') || '').slice(0, 400);
      if (!text) { res.writeHead(400); return res.end('missing u'); }
      const svg = await QRCode.toString(text, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#3B0A45', light: '#FFFFFF' } });
      res.writeHead(200, { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=3600' });
      return res.end(svg);
    }

    let rel = decodeURIComponent(url.pathname);
    if (rel === '/') rel = '/index.html';
    const file = path.normalize(path.join(PUBLIC_DIR, rel));
    if (!file.startsWith(PUBLIC_DIR + path.sep)) { res.writeHead(403); return res.end('forbidden'); }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('not found'); }
      const ext = path.extname(file).toLowerCase();
      const headers = {
        'content-type': MIME[ext] || 'application/octet-stream',
        'cache-control': ext === '.html' ? 'no-store' : rel.startsWith('/vendor/') ? 'public, max-age=86400' : 'public, max-age=300',
      };
      const zippable = ['.html', '.js', '.css', '.svg', '.json'].includes(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
      if (!zippable) { res.writeHead(200, headers); return res.end(data); }
      let gz = gzCache.get(file);
      if (!gz || gz.len !== data.length) { gz = { len: data.length, buf: zlib.gzipSync(data) }; gzCache.set(file, gz); }
      res.writeHead(200, { ...headers, 'content-encoding': 'gzip', vary: 'accept-encoding' });
      res.end(gz.buf);
    });
  } catch {
    res.writeHead(500); res.end('error');
  }
});

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4096 });

wss.on('connection', (ws) => {
  ws.alive = true;
  ws.room = null;
  ws.player = null;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', (raw) => {
    let m;
    try { m = JSON.parse(raw.toString()); } catch { return; }
    if (!m || typeof m.t !== 'string') return;
    try { handle(ws, m); } catch (e) { console.error('handler error', e); }
  });
  ws.on('close', () => {
    const { room, player: p } = ws;
    if (!room || !p || p.ws !== ws) return;
    p.connected = false;
    p.ws = null;
    // Keep the seat for a moment so a flaky connection can come back.
    p.drop = setTimeout(() => { if (!p.connected && room.players.has(p.id)) removePlayer(room, p); }, room.state === 'lobby' ? 6000 : 25000);
    if (rooms.has(room.code)) sendRoster(room);
  });
  ws.on('error', () => {});
});

// Heartbeat keeps proxies/tunnels from idling sockets out, and reaps dead ones.
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false;
    try { ws.ping(); } catch {}
  }
}, 20000).unref();

// Sweep rooms nobody is connected to any more.
setInterval(() => {
  const now = Date.now();
  for (const r of rooms.values()) {
    if (now - r.createdAt > 60000 && !humans(r).some((p) => p.connected)) { clearTimers(r); rooms.delete(r.code); }
  }
}, 30000).unref();

server.listen(PORT, () => {
  console.log(`Pinkout listening on http://localhost:${PORT}  (AI shoutcaster: ${llmConfig() ? 'on' : 'off, using built-in lines'})`);
});
