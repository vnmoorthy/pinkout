<p align="center">
  <img src="docs/hero.svg" alt="Pinkout" width="100%">
</p>

<h1 align="center">Pinkout</h1>

<p align="center">
  <b>A first-person paint brawl for the whole room.</b><br>
  Scan a QR code. Turn your body to aim. Splat everyone pink in 45 seconds.<br>
  No app install, no account, any number of phones.
</p>

<p align="center">
  <img alt="Node" src="https://img.shields.io/badge/node-%E2%89%A520-3B0A45">
  <img alt="three.js" src="https://img.shields.io/badge/three.js-0.187-F23DCB">
  <img alt="Realtime" src="https://img.shields.io/badge/realtime-WebSockets-FFBAFF">
  <img alt="License" src="https://img.shields.io/badge/license-MIT-3B0A45">
  <img alt="Built at" src="https://img.shields.io/badge/built%20at-Draki%20Pink%20Hackathon-FFBAFF">
</p>

---

## What it is

Pinkout turns a room full of people into one shared first-person arena.

One person taps **Host a room** and their phone shows a QR code. Everyone else scans it with their camera and is standing in the same pink 3D arena a few seconds later. You look around by **physically turning and tilting your phone** (gyroscope), you see everyone else in the room as an avatar across the arena, and you tap to fire paint.

- **Pink orbs** are worth 100, **gold orbs** 300. Orbs are shared: the first player to hit one takes it, and a new one appears for everybody.
- **Splat another player** for 150. Their screen is covered in paint for 1.5 seconds, then they get a short shield.
- **45 seconds.** Live rank the whole time, podium at the end, one tap for an instant rematch.

It was built in one evening at the [Draki Pink Hackathon](https://draki.ai/pinkhackathon) (San Francisco, December 4, 2026), where the brief was a consumer mobile app whose primary colour is `#FFBAFF`.

<p align="center">
  <img src="docs/screens/arena.png" alt="First-person arena" width="30%">
  &nbsp;
  <img src="docs/screens/lobby.png" alt="Lobby with QR code" width="30%">
</p>

## Why

Rooms full of strangers (hackathons, meetups, classrooms, offsites, parties) stay awkward. The phone party games that exist usually need a TV, an install or an account, and most stop at about eight players.

Pinkout needs nothing but the phones already in people's hands, starts in seconds, and puts the whole room in one game. Because aiming is done by turning your body, a round of Pinkout is something you can see from across the room: forty people spinning in place, shouting at whoever just splatted them.

## How to play

1. Open the app and tap **Host a room**. Show the QR code.
2. Everyone scans. A name and avatar are pre-filled; tap **Join**.
3. Host taps **Start the round**.
4. Turn and tilt your phone to aim (or drag the screen). Tap to fire.
5. Highest score after 45 seconds wins. Tap **Rematch now**.

Playing alone? **Play now vs bots** drops you straight into a round against five bots.

## Features

| | |
|---|---|
| **First-person 3D** | Real-time 3D arena rendered with three.js, a blaster in your hand, paint bursts, other players as avatars. |
| **Motion aiming** | Device-orientation (gyroscope) look controls with automatic calibration; drag-to-look fallback and a one-tap toggle. |
| **Whole-room multiplayer** | Authoritative WebSocket rooms, up to 500 players per room, 4-letter codes and QR join. |
| **Shared targets** | Everyone fights over the same orbs. First valid hit wins; the server decides. |
| **Player splats** | Hit another player to blind them with paint; shields stop spawn-camping. |
| **Live leaderboard** | Rank and top three pushed to every phone every 400 ms. |
| **Instant rematch** | One tap restarts the whole room. |
| **Bots** | Solo mode against five bots; hosts can add bots to any lobby. |
| **Resilient** | Late joiners enter the next round, dropped phones reconnect mid-round with their score, the host role migrates if the host leaves. |
| **AI shoutcaster** | Optional: an LLM writes a line about the winner after each round. Without a key the game uses built-in lines. |

## Architecture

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

  LLM["LLM shoutcaster<br/>OpenAI-compatible API<br/>(optional)"]

  Phones -- "GET / (gzip)" --> HTTP
  Phones <-- "JSON messages" --> WS
  GAME -. "round results" .-> LLM
  LLM -. "one-line shoutcast" .-> WS
```

### A round, message by message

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

### Design decisions

- **The client aims, the server decides.** Each phone works out what its crosshair is on (with a little aim assist) and reports it. The server owns every orb, score, stun and shield, so two phones can never both win the same orb.
- **Seats, not movement.** Players stand on a ring around the arena and only look around. That keeps the network traffic tiny, makes it playable in a crowded room, and means the whole game is controlled by turning your body.
- **No build step.** The client is one HTML file plus three.js served from the same origin, so there is nothing to load from a third-party CDN on bad venue Wi-Fi.
- **The game never depends on an API call.** The AI shoutcaster is fire-and-forget after the round ends, with a built-in fallback.

### Protocol

| Direction | Message | Purpose |
|---|---|---|
| client → server | `create`, `join` | Open a room or enter one (also used to reconnect with a player id) |
| client → server | `start`, `lobby`, `addbot`, `delbot` | Host controls |
| client → server | `hit`, `tag`, `miss` | A shot at an orb, at a player, or at nothing |
| client → server | `leave` | Leave the room |
| server → client | `joined`, `roster` | Room state and who is in it |
| server → client | `go` | Round start: seats, orbs, countdown, duration |
| server → client | `pop`, `splat`, `tagged`, `fx`, `shielded` | What just happened in the arena |
| server → client | `lb` | Leaderboard tick |
| server → client | `over`, `caster` | Results and the shoutcast line |

## Run it

```bash
git clone https://github.com/vnmoorthy/pinkout.git
cd pinkout
npm install
npm start          # http://localhost:3000
```

Phones need HTTPS for motion controls, so to play with other people expose it with any tunnel:

```bash
cloudflared tunnel --url http://localhost:3000
```

Open the tunnel URL on your phone, tap **Host a room**, and let people scan.

### Configuration

Everything is optional. Copy `.env.example` to `.env`.

| Variable | What it does |
|---|---|
| `OPENAI_API_KEY` | Turns on the AI shoutcaster using OpenAI |
| `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` | Use any OpenAI-compatible provider instead (for example TrustedRouter) |
| `PORT` | Server port (default 3000) |
| `GAME_MS` | Round length in milliseconds (default 45000) |

### Deploy

The server is one long-lived Node process with WebSockets, so use a host that supports those.

- **Docker:** `docker build -t pinkout . && docker run -p 3000:3000 pinkout`
- **Render:** `render.yaml` is included; create a Blueprint from this repo.

## Project layout

```
server.js            HTTP + WebSocket server, rooms, game loop, bots, shoutcaster
public/index.html    The whole client: UI, networking, three.js arena
public/vendor/       three.js, served locally
docs/                Images
deck/                Pitch deck
```

## Hackathon checklist

- Consumer mobile app: a party game played entirely on phones.
- `#FFBAFF` is the primary colour: it is the sky, the fog, the UI background and the theme colour.
- Sponsor tech: OpenAI-compatible LLM call for the post-round shoutcaster (OpenAI or TrustedRouter key).
- Built with Cursor.

## License

MIT
