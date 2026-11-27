# Ghostchi — Design (v3)

## Architecture
Single-page static app. No framework, no build step, no backend.

```
index.html   — structure, pet canvas, stats, fitness dashboard, shop, log
styles.css   — haunted theme, day/night, responsive layout, pixelated canvas
app.js       — all logic: sprites, pedometer, steps, weight, Cool/fans,
               state, tick, actions, evolution, Walk Points, shop, audio, render
mcp-server/server.js — dependency-free stdio MCP server (reference data only)
tests/interact.html  — iframe harness driving the app for headless tests
```

## Data model (localStorage key `ghostchi-v1`)
```js
{
  name, stage,            // 'egg' | 'baby' | 'lil' | 'elder'
  ageTicks,               // 1 tick = 5 s real = 1 in-game hour (display only in v2)
  hunger, happiness, energy, spook, clean,   // 0..100, fractional between ticks
  treats,
  totalFeeds, totalPlays, totalCleans,
  sleeping, alive, neglectTicks,
  muted, nightMode,       // 'auto' | 'day' | 'night'
  createdAt, lastSeen, log: [{time, text}],
  // v2 fitness fields (v1 saves migrate: missing fields default in load())
  stepsTotal, stepsToday, stepsDate,   // stepsDate = local YYYY-MM-DD
  streak, lastGoalDate,                // day streak for 2000-step goal days
  pedoStatus,                          // 'off' | 'on' | 'denied' | 'unsupported'
  demoSteps,                           // demo steps, counted separately
  evoBaseline,                         // stepsTotal at revive; evolution uses total - baseline
  weight, weightBurnAcc,               // weight units; accumulator toward 100-step burns
  claimedMilestones: [], accessories: [],  // 500/1000/1700 step rewards
  // v3 Walk Points + shop (v2 saves migrate: see load())
  points, pointsGranted,  // balance; watermark of points already paid for steps
  goalBonusDate,          // date the +20 daily-goal bonus was last paid
  upgrades: {},           // { heart: 1, soul: 2, ... } — only SHOP ids survive load()
  stepBlocks,             // 100-step blocks already paid treats / Swift Feet bonus
}
```

## Pixel sprites
- `SPRITES` in app.js: six 16x16 string maps (egg, baby, lil, elder,
  spirit, chubby) with a palette (`.` transparent, `K` outline/eye,
  `W` white, `w` pale lavender, `g` elder grey, `E` blinkable eye,
  `e` glint, `P` pink, `G` gold, `O` orange, `U` purple, `B` blue,
  `X` dead X-eye). Stage variants are row overrides on a shared ghost
  body (baby: blush + bib; lil: pink bow; elder: grey body + gold crown
  + moustache; spirit: pale body + X eyes + wispy hem; chubby: its own
  wider map).
- `drawSprite(canvas, key, frame)` draws to a 16x16 canvas scaled up
  with `image-rendering: pixelated`. Frame 0 = eyes open, frame 1 =
  blink (eye cells become body colour + a 1px closed-eye line) and the
  whole sprite bobs down one pixel. A 600 ms interval alternates frames.
- Accessories overlay after the base map (never on egg/spirit):
  Golden Sneakers (gold pixels at the feet), Star Hairpin (gold plus on
  the head), Cool Shades (two dark lenses). An Elder with Cool ≥ 70
  also gets the shades + a purple cloak down both sides.
- Outline colour is a mid purple (`#7b68d8`): near-black outlines were
  invisible against the dark stage background (caught by screenshot).
- Every sprite row is validated to be exactly 16 chars by the interact
  harness (`tests/interact.html`).

## Pedometer (step detection)
- `enablePedometer()`: on iOS, `DeviceMotionEvent.requestPermission()`
  (needs the click gesture); otherwise, if `ondevicemotion` exists, the
  listener is attached directly; if neither exists, status becomes
  `unsupported` with a plain-words message.
- `onMotion(e)`: magnitude of `accelerationIncludingGravity` (fallback
  `acceleration`); a step is a peak above 11.4 m/s² after re-arming
  below 10.6 m/s², with ≥ 280 ms between steps. Each step calls
  `addSteps(1)`.
- `addSteps(n, {demo})`: date rollover first; totals update; weight
  burn accumulator (100 steps → weight −1, floor 3); Walk Points
  (`grantStepPoints()`: floor(effective steps / 10) minus the
  `pointsGranted` watermark); 100-step block rewards (treats: 1 base +
  1 per Long Stride level; bonus points: 1 per Swift Feet level —
  both paid once per block via the `stepBlocks` watermark);
  daily-goal crossing updates the streak and pays the +20 WP bonus
  once per day (`goalBonusDate`); milestone check; `checkEvolution()`;
  save + render. Demo steps go through the same path but also bump
  `demoSteps`, and the button that adds them is labelled "Demo steps
  (for testing only)".
- Date rollover: if yesterday ended without the goal, the streak resets
  to 0; the streak is counted at the moment the goal is crossed, never
  twice (rollover never increments).

## Evolution state machine (steps ONLY)
- Effective steps = `stepsTotal - evoBaseline` (baseline 0 at birth,
  set to `stepsTotal` on revive).
- `egg` → `baby` at 200, `baby` → `lil` at 700, `lil` → `elder` at
  1700 effective steps. `checkEvolution()` reads steps only; the tick
  calls it but time/age/feeds/plays can never trigger it.
- Any stage → `spirit` (dead): hunger == 0 for 6 consecutive ticks;
  a chubby ghost adds 2 neglect ticks per tick, so overfeeding + no
  walking reaches the same death faster.
- `spirit` → `baby` (revive): costs 3 treats (1 with Second Chance),
  weight reset to 6, `evoBaseline = stepsTotal` — the revived ghost
  must walk again. Revival also resets `pointsGranted` and
  `stepBlocks` to 0, so the revived ghost re-earns points and treats
  for NEW steps only; the WP balance itself is kept, so nothing is
  ever double-paid.

## Weight
- Feed: weight +1 per meal (any food), capped at 20. Walk: every 100
  steps burn 1 (floor 3). Weight ≥ 10 → chubby form: `chubby` sprite,
  slower float animation (6 s), chubby speech lines, and the status
  line warns at weight ≥ 12 ("too heavy to float").

## Cool and popularity (derived, never stored)
- Cool = stage base (egg 0, baby 10, lil 30, elder 55) + min(45,
  floor(effective steps / 50)), clamped 0–100.
- Aura sparkles: 1 at Cool 20, 2 at 40, 3 at 60, 5 at 80.
- Fans = floor(total steps / 200) + stage bonus (baby 1, lil 5,
  elder 10). Titles: First Fan ≥ 1, Town Favourite ≥ 5, Ghost Idol
  ≥ 15, Ghost Legend ≥ 30. At 5+ fans, up to 3 mini fan-ghost canvases
  (baby sprite) appear on the stage with hearts.
- Milestones (total steps, once each): 500 → +3 treats + Golden
  Sneakers; 1000 → +5 treats + Star Hairpin; 1700 → +8 treats +
  Cool Shades. Claimed milestones are stored so a reload never
  double-pays.

## Walk Points, shop, and growth paths (v3)
- Points: `grantStepPoints()` pays floor(effective steps / 10) minus
  `pointsGranted` (clamped ≥ 0). The +20 daily-goal bonus fires once
  per day (`goalBonusDate`). Both watermarks live in the save, so a
  reload never double-pays.
- Treats: every 100 effective steps is a block. Each new block pays
  1 treat + 1 per Long Stride level, and +1 Walk Point per Swift
  Feet level, then `stepBlocks` advances. Same watermark discipline
  as points.
- Shop: `SHOP` table (id, name, desc, base cost, max level, growth
  path). Next-level cost = round(base × 1.5 ^ levels already bought).
  `buyUpgrade(id)` refuses unknown / maxed / unaffordable buys,
  deducts, persists, logs, and re-renders. The DOM is built once
  (`buildShop`); `updateShop` only refreshes levels, costs, and
  disabled states so a tick never steals button focus.
- Effects: `maxHunger()` = 100 + 10 × Strong Heart; `happyFactor()` =
  1 − 0.15 × Happy Soul (applied to happiness decay in `tick()` and
  offline decay); `computeCool()` adds +10 × Cool Aura;
  `reviveCost()` = 1 with Second Chance, else 3.
- Growth paths: `growthPath()` sums levels per path (Sturdy, Cheerful,
  Efficient Walker, Cool Star, Lucky Survivor) and returns the highest;
  ties go to the first shop item in that path; no levels bought means
  "Undecided". Shown in the pet meta-grid and under the shop balance,
  with a one-line blurb per path (`PATH_BLURBS`).
- Migration (`load()`): the check reads the raw parsed save, not the
  merged state — `defaultState()` already supplies `points: 0`, which
  would mask a missing field. A v2 save gets points =
  floor(effective steps / 10), `pointsGranted` the same, and
  `stepBlocks` = floor(effective steps / 100) — no retroactive treats.
  Upgrade ids not in `SHOP` are dropped (e.g. Lucky Charm, removed
  with the mini-game).
- No mini-games: Candy Catch (v1–v2) was removed entirely in v3 — the
  game code, its buttons and panel, its CSS, its harness section, and
  every doc mention. Treats come from walking instead, so the economy
  still closes and revive is never a soft-lock.

## Tick (every 5 s)
- Awake: hunger −1.2, happiness −0.9 × Happy Soul factor, energy −0.7,
  clean −0.4, spook +0.4 at night / −0.2 by day.
- Sleeping: energy +4, hunger −0.5, happiness −0.3 × factor, spook +0.2.
- Stats stay fractional between ticks: `clamp()` bounds only, it does
  not round (rounding would erase small effects like Happy Soul's 15%
  slower decay); display code rounds. Death still triggers exactly at
  hunger ≤ 0 for 6 ticks.
- Offline: on load, elapsed minutes (capped at 180) decay hunger −0.4/min,
  happiness −0.3/min × Happy Soul factor, energy −0.2/min, clean −0.2/min.
  Steps and weight never decay offline (the phone counts steps, not the tab).

## Rendering
- Pet is a `<canvas>` (16x16, pixelated, 210 px on screen). Stats are
  bars + numbers; Weight and Cool are bars too. The fitness dashboard
  shows steps today/total, distance (steps × 0.7 m), calories
  (steps × 0.04 kcal), the 2000-step goal bar, streak, pedometer
  status, the Enable button, and the Demo steps button with its
  honesty note. Popularity shows hearts, fan count, and title.
- Speech is a bubble fed by mood
  (`happy|hungry|sleepy|dirty|spooky|dead|chubby`) plus stage-specific
  and walking lines. The status line warns before death (hunger ≤ 15:
  "weak and limp"; weight ≥ 12: "too heavy to float"). The shop shows
  balance, growth path, and six upgrade cards with level pips and
  Buy buttons that disable when unaffordable or maxed.

## Sound
- WebAudio oscillators only, created lazily on first user gesture,
  muted by default (`muted: true`). Distinct bleeps for feed / play /
  evolve / death / buy / step.

## Kiro surfaces used
- Specs: this directory (requirements → design → tasks).
- Steering: `.kiro/steering/{product,tech,structure}.md`.
- Hooks: `.kiro/hooks/` — lint-on-save (`node --check`) and test-on-stop.
- MCP: `.kiro/settings/mcp.json` → `mcp-server/server.js` (care guide,
  evolution chart, speech lines — now with step thresholds, weight,
  Cool/fans, milestones, Walk Points, shop, and growth paths;
  explicitly no live browser state).
- Agents: `.kiro/agents/ghostchi-caretaker.json` — the caretaker agent.
- See `KIRO_USAGE.md` for the honest Devpost write-up, including what was
  not done inside a logged-in Kiro CLI session.
