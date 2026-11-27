# Ghostchi — the haunted Tamagotchi, resurrected

**Kiroween 2026 · Resurrection category · $100,000+ in prizes**

Ghostchi brings the 1996 Tamagotchi back from the dead — as a little ghost
living in your browser. Hatch it from an egg, feed it ghost candy, play
with it, keep it clean, let it sleep, and watch it evolve:

**Egg → Baby Ghost → Lil' Haunt → Elder Phantom**

Neglect it and it becomes a wandering spirit. Call it home again with
3 treats.

## Play it

No build step, no backend, no account.

```bash
# Option 1 — just open it
open index.html

# Option 2 — serve it (recommended)
python3 -m http.server 8000
# then open http://localhost:8000/
```

## Features

- **Real-time pet loop** — Hunger / Happiness / Energy / Spook / Cleanliness
  decay every 5 seconds, and keep decaying (capped) while the tab is closed.
- **Evolution** — care and Spook carry your ghost through four stages.
- **Death and revival** — Hunger at zero for 30 seconds kills the ghost;
  revive it for 3 treats. Candy Catch stays open to spirits, so you can
  always earn the revive cost.
- **Candy Catch mini-game** — 30 seconds, catch falling candy and souls,
  avoid spiders, earn treats.
- **Mood + speech** — spooky-cute lines that match how your ghost feels.
- **Day / night** — automatic by the clock, with a manual override.
- **Sound** — WebAudio bleeps, off by default.
- **Persistence** — everything lives in `localStorage` (`ghostchi-v1`).
- **Pixel art in code** — the ghost and egg are inline SVG drawn in
  `app.js`. No external images or fonts at runtime.

## How Kiro was used

Honestly, and in full, in [`KIRO_USAGE.md`](KIRO_USAGE.md). In short:
spec-first development under `.kiro/specs/ghostchi/`, steering docs,
two hooks, a local MCP server, and a custom caretaker agent. Kiro CLI
3.6.2 is installed on the build VM; CLI login is a human step still
pending, so no work here claims a logged-in Kiro CLI session — the
`.kiro/` artefacts were authored spec-first in this session.

## Project layout

```
index.html  styles.css  app.js          the app
mcp-server/server.js                    dependency-free MCP server (stdio)
tests/smoke.mjs                         headless smoke test (Node + Chrome)
.kiro/                                  specs, steering, hooks, MCP, agents
```

Run the checks:

```bash
node --check app.js
node --check mcp-server/server.js
node tests/smoke.mjs
```

## Submission checklist

- [x] Working app (static, no backend)
- [x] Public GitHub repo with MIT license and `/.kiro` at the root
- [x] Category: Resurrection
- [x] Kiro usage write-up (`KIRO_USAGE.md`)
- [ ] GitHub push (parent, after review)
- [ ] Live app URL (GitHub Pages)
- [ ] Demo video under 3 minutes, public on YouTube
- [ ] Devpost submission before Fri Dec 4, 2026 2:00 PM PT (Dec 5, 07:00 JST)

## License

MIT — see [LICENSE](LICENSE). Copyright 2026 satoshi114514.
