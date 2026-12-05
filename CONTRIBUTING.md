# Contributing to Pinkout

Thanks for wanting to make rooms louder. Pinkout is small on purpose: one server file, one client file, no build step. You can read the whole thing in an afternoon and change it in an evening.

## Get it running

```bash
git clone https://github.com/vnmoorthy/pinkout.git
cd pinkout
npm install
npm run dev        # restarts the server when server.js changes
```

Open <http://localhost:3000> and tap **Play now vs bots**. On a laptop you drag to look and click to fire. The client is a static file, so after editing `public/index.html` you only need to reload the page.

### Testing on a real phone

Motion controls need HTTPS, so put a tunnel in front of your local server:

```bash
cloudflared tunnel --url http://localhost:3000
```

Open the tunnel URL on your phone. To fill the room, open it on a second device, or tap **+ Add bot** in the lobby.

## Run the tests

```bash
npm test
```

This boots the real server and drives 40 simulated phones through lobby, round, results and rematch over real WebSockets. It takes a few seconds. If you change anything in `server.js`, it should still say `29 checks passed` (or more, if you added one).

For a bigger room: `SIM_PLAYERS=120 npm test`.

## Where things live

| File | What is in it |
|---|---|
| `server.js` | HTTP, WebSockets, rooms, the authoritative game loop, bots, the post-round extras |
| `public/index.html` | The entire client: screens, networking, the three.js arena, input |
| `test/sim.mjs` | The end-to-end room simulation |

## Principles

These are the constraints that make Pinkout work in a real room. Changes that keep them are easy to merge.

1. **The server decides.** Phones report what they aimed at. The server owns every orb, score, stun and shield. Never trust a score from a client.
2. **No build step, no framework.** If a change needs a bundler, it probably belongs in a different project.
3. **Nothing from a CDN.** Venue Wi-Fi is bad. Everything the client needs is served from the same origin.
4. **The round never waits on the network.** Anything slow or optional (LLM calls, images) happens after the round and must fail silently.
5. **It has to work with 40 people who have never seen it.** No instructions longer than one line. No sign-up. No settings you must touch.
6. **Pink.** `#FFBAFF` is the primary colour. The palette is at the top of the client's CSS.

## Pull requests

- Keep each PR to one idea. Small PRs get reviewed quickly.
- Run `npm test` before you push. CI runs it on Node 20, 22 and 24, and checks that the Docker image boots.
- If you changed how the game looks or feels, add a screenshot or a short clip to the PR.
- If you changed the protocol, update the protocol table in the README.
- New server behaviour should come with a check in `test/sim.mjs`.

## Good places to start

The [roadmap](README.md#roadmap) lists the bigger ideas. Smaller ones:

- A spectator view for a projector (`/?watch=CODE`).
- Sound and haptics polish.
- Accessibility: reduced motion, colour-blind friendly orb shapes.
- More bot personalities.
- Translations of the handful of UI strings.

Not sure whether an idea fits? [Open an issue](https://github.com/vnmoorthy/pinkout/issues/new/choose) first and ask.

## Reporting bugs

Use the bug report template. The most useful things to include are the phone model, the browser, how many players were in the room, and whether you were on motion or drag controls.

For security problems, please follow [SECURITY.md](SECURITY.md) instead of opening a public issue.

By contributing you agree that your work is released under the [MIT license](LICENSE), and that you will follow the [Code of Conduct](CODE_OF_CONDUCT.md).
