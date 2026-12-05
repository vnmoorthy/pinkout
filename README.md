<p align="center">
  <img src="docs/hero.svg" alt="Pinkout: a first-person paint brawl for the whole room. Scan a QR, turn your body to aim, tap to splat, 45 seconds." width="100%">
</p>

<p align="center">
  <a href="https://github.com/vnmoorthy/pinkout/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/vnmoorthy/pinkout/actions/workflows/ci.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-F23DCB?labelColor=3B0A45"></a>
  <img alt="Node 20.12 or newer" src="https://img.shields.io/badge/node-%E2%89%A5%2020.12-F23DCB?labelColor=3B0A45">
  <img alt="three.js 0.187" src="https://img.shields.io/badge/three.js-0.187-F23DCB?labelColor=3B0A45">
  <img alt="No build step" src="https://img.shields.io/badge/build%20step-none-F23DCB?labelColor=3B0A45">
  <a href="CONTRIBUTING.md"><img alt="PRs welcome" src="https://img.shields.io/badge/PRs-welcome-F23DCB?labelColor=3B0A45"></a>
</p>

<p align="center">
  <a href="#play-it-in-60-seconds"><b>Play it</b></a> ·
  <a href="#how-to-play">How to play</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#tested-like-a-real-room">Tests</a> ·
  <a href="#deploy">Deploy</a> ·
  <a href="#roadmap">Roadmap</a> ·
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

<br>

<p align="center">
  <img src="docs/screens/lobby.png" alt="The host's lobby: a room code, a QR code and the players who have joined" width="29%">
  &nbsp;&nbsp;
  <img src="docs/demo.webp" alt="A live round: turning to aim, popping orbs, splatting another player, then getting splatted" width="29%">
  &nbsp;&nbsp;
  <img src="docs/screens/results.png" alt="The podium after a round, with the shoutcaster line and personal stats" width="29%">
</p>

<p align="center">
  <sub>The host's lobby, a live 20-player round, and the podium. Recorded from the real client; the other 19 players are bots and simulated phones.</sub>
</p>

## What is Pinkout?

Pinkout turns a room full of people into one shared first-person arena, using nothing but the phones already in their hands.

One person taps **Host a room** and their phone shows a QR code. Everyone else points a camera at it and, a few seconds later, is standing in the same pink 3D arena. You look around by **physically turning and tilting your phone**, you can see every other player standing across the arena, and you tap to fire paint.

A round lasts 45 seconds. Then there is a podium, a shoutcaster line about the winner, a fresh fact about the colour pink, and a one-tap rematch.

- **No app.** It is a web page. Scanning the QR is the install.
- **No account.** A name and an avatar are pre-filled. Tap Join.
- **No TV.** Every phone is its own first-person view. There is no shared screen to crowd around.
- **No eight-player cap.** A room holds up to 500 players.

## Play it in 60 seconds

```bash
git clone https://github.com/vnmoorthy/pinkout.git
cd pinkout
npm install
npm start
```

Open <http://localhost:3000> and tap **Play now vs bots**. On a laptop you drag to look and click to fire.

To play with a room, phones need HTTPS (browsers only hand out motion-sensor data on secure pages). Any tunnel works:

```bash
cloudflared tunnel --url http://localhost:3000
```

Open the tunnel URL on your phone, tap **Host a room**, and hold up the QR code.

<details>
<summary>Prefer Docker, or a one-click deploy?</summary>

<br>

```bash
docker build -t pinkout . && docker run -p 3000:3000 pinkout
```

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/vnmoorthy/pinkout)

</details>

## How to play

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/screens/home.png" alt="Home screen" width="100%"></td>
    <td align="center" width="25%"><img src="docs/screens/lobby.png" alt="Lobby with QR code" width="100%"></td>
    <td align="center" width="25%"><img src="docs/screens/tag.png" alt="Splatting another player" width="100%"></td>
    <td align="center" width="25%"><img src="docs/screens/splat.png" alt="Getting splatted" width="100%"></td>
  </tr>
  <tr>
    <td align="center"><b>1. Host</b><br><sub>Tap <b>Host a room</b>. Your phone becomes the QR code.</sub></td>
    <td align="center"><b>2. Scan</b><br><sub>Everyone scans and lands in the lobby. Late? You are in the next round.</sub></td>
    <td align="center"><b>3. Turn, aim, splat</b><br><sub>Turn your body to aim. Tap to fire at orbs and at each other.</sub></td>
    <td align="center"><b>4. Get splatted</b><br><sub>Hit by someone else? Your screen is paint for 1.5 seconds.</sub></td>
  </tr>
</table>

| You hit | You get |
|---|---|
| A pink orb | **100** |
| A gold orb | **300** |
| Another player | **150**, and their screen is covered in paint for 1.5 seconds |
| Several orbs in a row | **+10** per consecutive hit, up to **+100** a shot. A miss resets it. |

Orbs are shared by the whole room: the first player to hit one takes it, and a new one appears for everybody. A player who has just been splatted gets a short shield, so nobody can be spawn-camped.

Playing alone? **Play now vs bots** drops you straight into a round against five bots.

## Why it works in a real room

Rooms full of strangers (hackathons, meetups, classrooms, offsites, parties) stay awkward. The phone party games that exist usually need a TV, an install or an account, and most stop at about eight players.

Pinkout was designed around the opposite constraints:

| | |
|---|---|
| **Your body is the controller** | Aiming is done with the phone's motion sensors, with automatic calibration. A round of Pinkout is something you can see from across the room: forty people spinning in place and shouting at whoever just splatted them. |
| **The whole room, one arena** | Authoritative WebSocket rooms hold up to 500 players. Everyone gets a seat on a ring and can see everyone else. |
| **Seconds to start** | A 4-letter room code and a QR. No store, no sign-up, no pairing. |
| **Everyone fights over the same things** | Shared orbs, and a live leaderboard with your own rank pushed to every phone every 400 ms. |
| **It survives bad Wi-Fi** | Dropped phones reconnect mid-round with their score. Late joiners enter the next round. If the host leaves, the room is handed to someone else. Nothing is loaded from a third-party CDN. |
| **Extras, never requirements** | After each round the results screen can add an AI shoutcaster line (any OpenAI-compatible LLM), a live fact about the colour pink ([Context.dev](https://context.dev)) and an AI victory poster of the winner ([Runware](https://runware.ai)). The game itself runs with no keys at all. |
| **It degrades politely** | No motion sensor, or permission denied? Drag to look. A one-tap toggle switches between the two. |

## How it works

One Node.js process, no framework. One HTML file, no build step. About 1,500 lines in total.

```mermaid
flowchart LR
  subgraph Phones["Phones (any number)"]
    direction TB
    UI["Single-file web client<br/>lobby, HUD, results"]
    R3["three.js renderer<br/>first-person arena"]
    IN["Input<br/>gyroscope + touch"]
    IN --> R3
    UI --- R3
  end

  subgraph Server["Node.js server (one process, no framework)"]
    direction TB
    HTTP["HTTP<br/>static client, /qr.svg, /healthz"]
    WS["WebSocket hub<br/>/ws"]
    ROOMS["Rooms<br/>lobby, seats, host migration, reconnect"]
    GAME["Authoritative game loop<br/>orbs, hits, splats, shields, scores"]
    BOTS["Bots"]
    LB["Leaderboard tick<br/>every 400 ms"]
    WS --> ROOMS --> GAME
    BOTS --> GAME
    GAME --> LB --> WS
  end

  subgraph Extras["After the round (all optional)"]
    direction TB
    LLM["Shoutcaster line<br/>any OpenAI-compatible LLM"]
    FACT["Live pink fact<br/>Context.dev"]
    POSTER["Victory poster<br/>Runware"]
  end

  Phones -- "GET / (gzip)" --> HTTP
  Phones <-- "JSON messages" --> WS
  GAME -. "round results" .-> Extras
  Extras -. "caster, fact, poster" .-> WS
```

### Design decisions

- **The client aims, the server decides.** Each phone works out what its crosshair is on, with a little aim assist, and reports it. The server owns every orb, score, stun and shield, so two phones can never both win the same orb.
- **Seats, not movement.** Players stand on a ring around the arena and only look around. That keeps network traffic tiny, makes the game playable in a crowded room, and means the whole thing is controlled by turning your body.
- **No build step.** The client is one HTML file plus three.js served from the same origin. There is nothing to fetch from a CDN on bad venue Wi-Fi, and nothing to compile before you can change it.
- **The game never waits on an API call.** The shoutcaster line, the pink fact and the victory poster are all fire-and-forget after the round ends. A built-in line is already on screen, and anything that fails or times out is simply left out.

<details>
<summary><b>A round, message by message</b></summary>

<br>

```mermaid
sequenceDiagram
  participant H as Host phone
  participant S as Server
  participant P as Other phones

  H->>S: create
  S-->>H: joined (room code) + roster
  Note over H: shows QR for /?r=CODE
  P->>S: join (code)
  S-->>H: roster
  S-->>P: joined + roster
  H->>S: start
  S-->>H: go (seats, orbs, countdown, duration)
  S-->>P: go (seats, orbs, countdown, duration)
  loop 45 seconds
    P->>S: hit (orb id) / tag (player id) / miss
    S-->>H: pop (orb gone, new orb, who scored)
    S-->>P: pop / splat / tagged
    S-->>H: lb (top 5, your rank) every 400 ms
    S-->>P: lb (top 5, your rank) every 400 ms
  end
  S-->>H: over (podium, your stats, shoutcast)
  S-->>P: over (podium, your stats, shoutcast)
  H->>S: start (rematch)
```

</details>

<details>
<summary><b>The wire protocol</b></summary>

<br>

Every message is a small JSON object with a type field `t`, sent over one WebSocket at `/ws`.

| Direction | Message | Purpose |
|---|---|---|
| client → server | `create`, `join` | Open a room or enter one (also used to reconnect with a player id) |
| client → server | `start`, `lobby`, `addbot`, `delbot` | Host controls |
| client → server | `hit`, `tag`, `miss` | A shot at an orb, at a player, or at nothing |
| client → server | `profile`, `leave` | Change name or avatar, leave the room |
| server → client | `joined`, `roster` | Room state and who is in it |
| server → client | `go` | Round start: seats, orbs, countdown, duration |
| server → client | `pop`, `splat`, `tagged`, `fx`, `shielded` | What just happened in the arena |
| server → client | `lb` | Leaderboard tick |
| server → client | `wait` | You joined mid-round and are parked until the next one |
| server → client | `over`, `caster` | Results and the shoutcast line |
| server → client | `fact`, `poster` | Optional extras that arrive after the results: a pink fact, a victory poster |
| server → client | `err` | Unknown room, or room full |

There are two HTTP endpoints besides the static client: `/qr.svg?u=…` renders the join QR code, and `/healthz` reports rooms, players, uptime and which optional extras are switched on.

</details>

## Tested like a real room

`npm test` boots the real server and drives **40 simulated phones** through lobby, round, results and rematch over real WebSockets. It checks the things that go wrong at a party: two phones hitting the same orb, a phone dropping mid-round, someone arriving late, the host walking out.

```text
$ npm test

  ok  40 phones in the lobby, roster broadcast to host
  ok  non-host cannot start the round
  ok  round starts with 36 shared orbs and 41 seats
  ok  every phone got its own seat in the arena
  ok  late joiner is parked until the next round
  ok  dropped phone reconnects and resumes mid-round
  ok  server scores equal the points each phone was awarded (39/39)
  ok  orbs are contested: 463 awarded, each to exactly one player
  ok  shields limit how often one player can be splatted
  ok  instant rematch starts for everyone, including the late joiner
  ok  host leaving hands the room to another player
  ok  solo mode puts you against 5 bots that actually score
  ...

29 checks passed with 40 simulated phones.
```

Want a bigger room? `SIM_PLAYERS=120 npm test`.

## Configuration

Everything is optional. Pinkout runs with no keys at all. Copy `.env.example` to `.env` to change something.

| Variable | What it does |
|---|---|
| `OPENAI_API_KEY` | Turns on the AI shoutcaster using OpenAI |
| `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` | Use any OpenAI-compatible provider for the shoutcaster instead |
| `CONTEXT_DEV_API_KEY` | Raises the rate limit for the live pink fact, which also works without a key |
| `RUNWARE_API_KEY`, `RUNWARE_MODEL` | Turns on the AI victory poster of each round's winner |
| `PORT` | Server port (default `3000`) |
| `GAME_MS` | Round length in milliseconds (default `45000`) |

## Deploy

The server is one long-lived Node process with WebSockets, so use a host that supports those (serverless functions will not work).

- **Docker:** `docker build -t pinkout . && docker run -p 3000:3000 pinkout`
- **Render:** [`render.yaml`](render.yaml) is included. Use the button above, or create a Blueprint from this repo.
- **Anything else:** `npm ci --omit=dev && node server.js` behind HTTPS. `/healthz` is there for health checks.

## Project layout

```
server.js            HTTP + WebSocket server, rooms, game loop, bots, shoutcaster
public/index.html    The whole client: UI, networking, three.js arena
public/vendor/       three.js, served locally
test/sim.mjs         End-to-end room simulation (40 phones by default)
deck/                Pitch deck (HTML and PowerPoint) and the 3-minute storyboard
docs/                Images used in this README
```

## Roadmap

Ideas, not promises. None of these are built yet, and each one is a good place to start contributing.

- **Team modes.** Split the room in two and paint for your side.
- **Brandable arenas.** Any colour, any logo in the sky, for events and offsites.
- **Spectator screen.** An optional big-screen view of the arena and the leaderboard for a projector.
- **More to shoot.** Moving orbs, decoys, a boss orb the whole room has to gang up on.
- **A hosted public instance**, so trying it does not start with `git clone`.

Have a better idea? [Open an issue](https://github.com/vnmoorthy/pinkout/issues/new/choose).

## Contributing

The whole game is two files, there is no build step, and `npm test` tells you in a few seconds whether a room still works. That makes Pinkout a friendly codebase to change. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

## The pitch deck

Pinkout was built in one evening at the [Draki Pink Hackathon](https://draki.ai/pinkhackathon) (San Francisco, December 4, 2026), where the brief was a consumer mobile app whose primary colour is `#FFBAFF`. In Pinkout that pink is the sky, the fog, the arena, the UI and the paint you fire.

<p align="center">
  <img src="docs/deck.png" alt="Six slides from the Pinkout pitch deck" width="100%">
</p>

The ten-slide deck is in [`deck/`](deck/) as [HTML](deck/index.html) and [PowerPoint](deck/Pinkout.pptx), with the [3-minute presenter storyboard](deck/STORYBOARD.md).

## License

[MIT](LICENSE). Use it at your next event.

<p align="center">
  <br>
  <b>If Pinkout made a room louder, a ⭐ helps the next host find it.</b>
</p>
