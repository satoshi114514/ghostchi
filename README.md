# Ghostchi — the haunted Tamagotchi, resurrected as a fitness app

**Kiroween 2026 · Resurrection category · $100,000+ in prizes**

Ghostchi brings the 1996 Tamagotchi back from the dead — as a little ghost
living in your browser. But this is a **fitness app**: your ghost only
evolves when you actually walk. Feed it, walk with it, keep it slim and
cool — and watch it become the most popular ghost in town:

**Egg → Baby Ghost (200 steps) → Lil' Haunt (700) → Elder Phantom (1700)**

Neglect it and it becomes a wandering spirit. Call it home again with
3 treats — then walk it back up again.

## Play it

No build step, no backend, no account.

```bash
# Option 1 — just open it
open index.html

# Option 2 — serve it (recommended)
python3 -m http.server 8000
# then open http://localhost:8000/
```

On your **phone**, tap "Enable pedometer" and walk for real — the
accelerometer counts your steps. On a desktop without a motion sensor,
use the clearly labelled "Add 50 demo steps" button to preview
evolution (demo steps are for testing only; real evolution uses your
phone's motion sensor).

## Features

- **Real pixel art** — every stage is a distinct 16x16 dot-art sprite
  (egg, baby, lil, elder, wandering spirit, chubby) drawn in code on a
  canvas, with a blink/bob animation. No external images or fonts.
- **Pedometer-gated evolution** — 200 / 700 / 1700 real steps. Time
  alone never evolves your ghost. Progress is shown as "X / Y steps
  to evolve".
- **Fitness dashboard** — steps today/total, distance (steps × 0.7 m),
  calories (steps × 0.04 kcal), a 2000-step daily goal, and a day streak.
- **Weight** — every meal is +1 weight; every 100 steps burn 1. At
  weight 10+ your ghost turns Chubby: a round, slow, heavy pixel ghost
  that fades twice as fast when hungry.
- **Cool** — stage base (Egg 0, Baby 10, Lil' 30, Elder 55) + steps ÷ 50.
  An Elder Phantom with Cool 70+ wears sunglasses and a cloak, with
  sparkles that grow as Cool rises.
- **Popularity** — fans = total steps ÷ 200 + stage bonus, shown as
  hearts, a fan count, and titles: First Fan (1) → Town Favourite (5)
  → Ghost Idol (15) → Ghost Legend (30). At 5+ fans, mini fan-ghosts
  appear on the stage with hearts.
- **Walking milestones** — 500 steps: +3 treats + Golden Sneakers.
  1000 steps: +5 treats + Star Hairpin. 1700 steps: +8 treats + Cool
  Shades. Accessories are drawn onto the pixel sprite.
- **Real-time pet loop** — Hunger / Happiness / Energy / Spook /
  Cleanliness decay every 5 seconds, and keep decaying (capped) while
  the tab is closed.
- **Death and revival** — Hunger at zero for 30 seconds kills the ghost;
  the status line warns first ("weak and limp", "too heavy to float").
  Revive it for 3 treats — slimmed down, and it must walk again to
  re-evolve. Candy Catch stays open to spirits, so you can always earn
  the revive cost.
- **Candy Catch mini-game** — 30 seconds, catch falling candy and souls,
  avoid spiders, earn treats.
- **Mood + speech** — spooky-cute lines that match how your ghost feels,
  including chubby and walking lines.
- **Day / night** — automatic by the clock, with a manual override.
- **Sound** — WebAudio bleeps, off by default.
- **Persistence** — everything lives in `localStorage` (`ghostchi-v1`),
  including steps. A v1 save migrates gracefully (old pets keep their
  stage; step counters start at 0).

## How Kiro was used

Honestly, and in full, in [`KIRO_USAGE.md`](KIRO_USAGE.md). In short:
spec-first development under `.kiro/specs/ghostchi/`, steering docs,
two hooks, a local MCP server, and a custom caretaker agent. Kiro CLI
3.6.2 is installed on the build VM; CLI login is a human step still
pending, so no work here claims a logged-in Kiro CLI session — the
`.kiro/` artefacts were authored spec-first in this session.

## Project layout

```
index.html  styles.css  app.js          the app (pixel sprites + pedometer)
mcp-server/server.js                    dependency-free MCP server (stdio)
tests/smoke.mjs                         headless smoke test (Node + Chrome)
tests/interact.html                     iframe harness: steps, weight, Cool,
                                        fans, persistence, death/revive
.kiro/                                  specs, steering, hooks, MCP, agents
```

Run the checks:

```bash
node --check app.js
node --check mcp-server/server.js
node tests/smoke.mjs   # also runs the interact harness in headless Chrome
```

## Submission checklist

- [x] Working app (static, no backend)
- [x] Public GitHub repo with MIT license and `/.kiro` at the root
- [x] Category: Resurrection
- [x] Kiro usage write-up (`KIRO_USAGE.md`)
- [ ] GitHub push (parent, after review)
- [ ] Live app URL (GitHub Pages)
- [ ] Demo video under 3 minutes, public on YouTube
- [ ] Real phone walk test (enable pedometer, walk, confirm steps count)
- [ ] Devpost submission before Fri Dec 4, 2026 2:00 PM PT (Dec 5, 07:00 JST)

## License

MIT — see [LICENSE](LICENSE). Copyright 2026 satoshi114514.
