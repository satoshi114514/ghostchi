# Ghostchi — Design (v2)

## Architecture
Single-page static app. No framework, no build step, no backend.

```
index.html   — structure, pet canvas, stats, fitness dashboard, game, log
styles.css   — haunted theme, day/night, responsive layout, pixelated canvas
app.js       — all logic: sprites, pedometer, steps, weight, Cool/fans,
               state, tick, actions, evolution, game, audio, render
mcp-server/server.js — dependency-free stdio MCP server (reference data only)
tests/interact.html  — iframe harness driving the app for headless tests
```

## Data model (localStorage key `ghostchi-v1`)
```js
{
  name, stage,            // 'egg' | 'baby' | 'lil' | 'elder'
  ageTicks,               // 1 tick = 5 s real = 1 in-game hour (display only in v2)
  hunger, happiness, energy, spook, clean,   // 0..100
  treats, souls, bestScore, gamesPlayed,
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
  burn accumulator (100 steps → weight −1, floor 3); daily-goal
  crossing updates the streak; milestone check; `checkEvolution()`;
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
- `spirit` → `baby` (revive): costs 3 treats, weight reset to 6,
  `evoBaseline = stepsTotal` — the revived ghost must walk again.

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

## Tick (every 5 s)
- Awake: hunger −1.2, happiness −0.9, energy −0.7, clean −0.4,
  spook +0.4 at night / −0.2 by day.
- Sleeping: energy +4, hunger −0.5, happiness −0.3, spook +0.2.
- Offline: on load, elapsed minutes (capped at 180) decay hunger −0.4/min,
  happiness −0.3/min, energy −0.2/min, clean −0.2/min. Steps and
  weight never decay offline (the phone counts steps, not the tab).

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
  "weak and limp"; weight ≥ 12: "too heavy to float").

## Mini-game: Candy Catch
- 30 s round. `setInterval` spawns a falling item every 650 ms and moves
  items every 40 ms. Candy/soul = +1 treat, +1 score; spider = −1 score.
  Items are DOM buttons (keyboard-focusable), not canvas, so they work
  with assistive tech and need no assets.

## Sound
- WebAudio oscillators only, created lazily on first user gesture,
  muted by default (`muted: true`). Distinct bleeps for feed / play /
  evolve / death / catch / step.

## Kiro surfaces used
- Specs: this directory (requirements → design → tasks).
- Steering: `.kiro/steering/{product,tech,structure}.md`.
- Hooks: `.kiro/hooks/` — lint-on-save (`node --check`) and test-on-stop.
- MCP: `.kiro/settings/mcp.json` → `mcp-server/server.js` (care guide,
  evolution chart, speech lines — now with step thresholds, weight,
  Cool/fans and milestones; explicitly no live browser state).
- Agents: `.kiro/agents/ghostchi-caretaker.json` — the caretaker agent.
- See `KIRO_USAGE.md` for the honest Devpost write-up, including what was
  not done inside a logged-in Kiro CLI session.
