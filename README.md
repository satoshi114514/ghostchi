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
  re-evolve. Treats come from walking, so even a wandering spirit with
  0 treats can walk 100 steps and earn its way home: revive is never
  a soft-lock.
- **Walk Points + Power Up shop** — every 10 steps is 1 Walk Point
  (watermarked, so reloads never double-pay); hitting the 2000-step
  daily goal adds +20 once a day. Spend points on six permanent
  upgrades: Strong Heart 20 WP (max Hunger +10/level, max 3), Happy
  Soul 20 WP (Happiness decays 15% slower/level, max 3), Long Stride
  30 WP (+1 treat per 100 steps/level, max 2), Swift Feet 30 WP
  (+1 Walk Point per 100 steps/level, max 2), Cool Aura 40 WP
  (+10 Cool/level, max 2), Second Chance 50 WP (revive for 1 treat
  instead of 3, max 1). Costs rise 50% per level already bought.
  Buttons disable when unaffordable or maxed; every purchase is logged.
- **Treats from walking, no mini-games** — every 100 steps earns
  +1 treat, so feeding is earned, not free. There are no mini-games
  in this app at all: walking is the whole game.
- **Growth paths** — each upgrade pushes the ghost down a different
  path: Sturdy, Cheerful, Efficient Walker, Cool Star, or Lucky
  Survivor. The path with the most levels bought is shown under the
  shop and next to the pet's name, so how long you walk — and what
  you spend your points on — visibly decides how your ghost grows up.
- **Mood + speech** — spooky-cute lines that match how your ghost feels,
  including chubby and walking lines.
- **Day / night** — automatic by the clock, with a manual override.
- **Sound** — WebAudio bleeps, off by default.
- **Persistence** — everything lives in `localStorage` (`ghostchi-v1`),
  including steps. A v1 save migrates gracefully (old pets keep their
  stage; step counters start at 0); a v2 save migrates to v3 with a
  starting Walk Points balance of floor(effective steps ÷ 10) and its
  100-step block watermark set, so old pets are neither cheated nor
  reset — and get no retroactive treats for steps walked before v3.
  Demo steps earn points and treats at the same rate as real steps:
  they are the app's labelled testing control, for desktops without a
  motion sensor — noted honestly here and in the UI.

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
                                        fans, persistence, death/revive,
                                        Walk Points, shop, v2 migration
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
