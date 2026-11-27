# Ghostchi — Design

## Architecture
Single-page static app. No framework, no build step, no backend.

```
index.html   — structure, buttons, stats bars, game area, log
styles.css   — haunted theme, day/night, responsive layout, pixel feel
app.js       — all logic: state, tick, actions, evolution, game, audio, render
mcp-server/server.js — dependency-free stdio MCP server (reference data only)
```

## Data model (localStorage key `ghostchi-v1`)
```js
{
  name, stage,            // 'egg' | 'baby' | 'lil' | 'elder'
  ageTicks,               // 1 tick = 5 s real = 1 in-game hour
  hunger, happiness, energy, spook, clean,   // 0..100
  treats, souls, bestScore, gamesPlayed,
  totalFeeds, totalPlays, totalCleans,
  sleeping, alive, neglectTicks,
  muted, nightMode,       // 'auto' | 'day' | 'night'
  createdAt, lastSeen, log: [{time, text}]
}
```

## State machine
- `egg` → `baby`: ageTicks ≥ 6 OR totalFeeds ≥ 2
- `baby` → `lil`: ageTicks ≥ 24 AND happiness ≥ 40 AND totalPlays ≥ 2
- `lil` → `elder`: ageTicks ≥ 60 AND spook ≥ 40
- Any stage → `spirit` (dead): hunger == 0 for 6 consecutive ticks
- `spirit` → `baby` (revive): costs 3 treats, stats reset to 60/60/60/30/80

## Tick (every 5 s)
- Awake: hunger −1.2, happiness −0.9, energy −0.7, clean −0.4,
  spook +0.4 at night / −0.2 by day.
- Sleeping: energy +4, hunger −0.5, happiness −0.3, spook +0.2.
- Offline: on load, elapsed minutes (capped at 180) decay hunger −0.4/min,
  happiness −0.3/min, energy −0.2/min, clean −0.2/min.

## Rendering
- Pet is an inline SVG drawn in code (`ghostSVG()` in app.js): egg with
  spots and a crack; ghost body with wavy hem, expressions by mood
  (sleeping = closed eyes, dead = X eyes, hungry = worried mouth,
  happy = smile + blush, Elder = gold crown, Lil' Haunt = pink bow).
  No external images; `image-rendering: pixelated` for the pixel feel.
- Stats are bars + numbers; evolution is a 4-step track with a progress bar.
- Speech is a bubble fed by mood (`happy|hungry|sleepy|dirty|spooky|dead`)
  plus stage-specific lines (egg, baby, elder).

## Mini-game: Candy Catch
- 30 s round. `setInterval` spawns a falling item every 650 ms and moves
  items every 40 ms. Candy/soul = +1 treat, +1 score; spider = −1 score.
  Items are DOM buttons (keyboard-focusable), not canvas, so they work
  with assistive tech and need no assets.

## Sound
- WebAudio oscillators only, created lazily on first user gesture,
  muted by default (`muted: true`). Distinct bleeps for feed / play /
  evolve / death / catch.

## Kiro surfaces used
- Specs: this directory (requirements → design → tasks).
- Steering: `.kiro/steering/{product,tech,structure}.md`.
- Hooks: `.kiro/hooks/` — lint-on-save (`node --check`) and test-on-stop.
- MCP: `.kiro/settings/mcp.json` → `mcp-server/server.js` (care guide,
  evolution chart, speech lines; explicitly no live browser state).
- Agents: `.kiro/agents/ghostchi-caretaker.json` — the caretaker agent.
- See `KIRO_USAGE.md` for the honest Devpost write-up, including what was
  not done inside a logged-in Kiro CLI session.
