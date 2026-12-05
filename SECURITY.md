# Security

## Reporting a vulnerability

Please do not open a public issue for a security problem.

Report it privately through GitHub: go to the repository's **Security** tab and choose **Report a vulnerability**, or use [this link](https://github.com/vnmoorthy/pinkout/security/advisories/new). You will get a reply as soon as the maintainer has read it.

Useful things to include:

- What you found and where (file and line, if you know).
- Steps to reproduce it, or a proof of concept.
- What an attacker could do with it.

## What is in scope

Pinkout is a small game server, so the interesting surface is small too:

- **WebSocket message handling** in `server.js`: anything that lets one client crash the server, read another room, take over the host role, or forge scores.
- **The static file server** in `server.js`: path traversal out of `public/`.
- **The client** in `public/index.html`: script injection through player names, avatars, room codes or anything else a player controls.
- **The QR endpoint** (`/qr.svg`).

## What is already in place

- The server is authoritative for orbs, scores, stuns and shields. Clients only report what they aimed at.
- Messages are capped at 4 KB, and names and avatars are sanitised and length-limited on the server.
- The client escapes player-controlled text before putting it in the page.
- Static file paths are normalised and checked against `public/`. The test suite covers this.
- Rooms are capped at 500 players and are removed when the last person leaves.

## What is out of scope

- Players cheating at a party game by modifying their own client to aim perfectly. The server stops forged scores and double-claimed orbs, but it does not try to tell a very good player from an aimbot.
- Denial of service that needs a large amount of traffic. Put a rate limiter or a proxy in front of a public deployment.

## Supported versions

Only the latest commit on `main` is supported.
