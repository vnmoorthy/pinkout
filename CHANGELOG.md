# Changelog

All notable changes to Pinkout are listed here. The format follows [Keep a Changelog](https://keepachangelog.com), and versions follow [Semantic Versioning](https://semver.org).

## [1.0.0] - 2026-12-04

The first release, built in one evening at the Draki Pink Hackathon in San Francisco.

### Added

- First-person 3D arena rendered with three.js, with a blaster, paint bursts and every other player visible across the ring.
- Motion aiming using the phone's orientation sensors, with automatic calibration, a drag-to-look fallback and a one-tap toggle between them.
- Realtime rooms over WebSockets: 4-letter room codes, QR join, up to 500 players per room.
- Authoritative game loop on the server: shared orbs (pink 100, gold 300), streak bonus, player splats (150) with a 1.5 second paint-out and a short shield afterwards.
- Live leaderboard pushed to every phone every 400 ms, a podium, personal stats and a one-tap rematch.
- Bots: a solo mode against five bots, and up to eight bots in any lobby.
- Resilience: mid-round reconnect that keeps your score, late joiners parked until the next round, host migration when the host leaves.
- Post-round extras, all optional: an AI shoutcaster line (any OpenAI-compatible LLM), a live pink fact (Context.dev) and an AI victory poster of the winner (Runware). Built-in shoutcaster lines are used when no key is set.
- End-to-end room simulation (`npm test`): 29 checks with 40 simulated phones.
- Dockerfile and a Render blueprint.
- Pitch deck (HTML and PowerPoint) and a 3-minute presenter storyboard.

[1.0.0]: https://github.com/vnmoorthy/pinkout/releases/tag/v1.0.0
