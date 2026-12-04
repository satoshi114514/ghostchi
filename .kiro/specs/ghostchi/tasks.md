# Ghostchi — Tasks

## v1 (done, verified by `node tests/smoke.mjs`)
- [x] Spec-first skeleton: requirements.md, design.md, tasks.md
- [x] Steering docs: product.md, tech.md, structure.md
- [x] App shell: index.html (pet stage, stats, actions, game, log, about)
- [x] Theme: styles.css (haunted dark theme, day/night, responsive, no external fonts/images)
- [x] Pet rendering: pixel-style SVG ghost + egg in code, expressions by mood/stage
- [x] State + persistence: localStorage `ghostchi-v1`, capped offline decay on load
- [x] Tick loop (5 s): stat decay, sleep recovery, neglect → death
- [x] Care actions: feed (3 foods, treat costs), play, clean, sleep toggle, rename, reset
- [x] Evolution: Egg → Baby Ghost → Lil' Haunt → Elder Phantom with documented thresholds
- [x] Death + revive: wandering spirit state, revive for 3 treats back to Baby Ghost
- [x] Candy Catch mini-game: 30 s, falling candy/souls/spiders, score, treats, best score
- [x] Mood + speech system: spooky-cute lines per mood and stage
- [x] Day/night: Auto by clock + manual Day/Night override
- [x] Sound: WebAudio bleeps, off by default, toggleable
- [x] Hooks: lint-on-save (`node --check`) and test-on-stop JSON hooks
- [x] MCP: dependency-free stdio server (care guide / evolution / speech) + mcp.json wiring
- [x] Custom agent: ghostchi-caretaker.json
- [x] Headless test: serve locally, verify load with no console errors, exercise feed/play/game/persistence
- [x] README.md, LICENSE (MIT), .gitignore (never ignores .kiro), KIRO_USAGE.md

## v2 — dot art + pedometer fitness (done, verified by `node tests/smoke.mjs`)
- [x] Dot-art sprites: 6 distinct 16x16 string pixel-maps (egg, baby, lil, elder, spirit, chubby) with palette, rendered to `<canvas>` with `image-rendering: pixelated`; 2 animation frames (eyes open / blink + bob)
- [x] Sprite outline fix: near-black outlines were invisible on the dark stage (caught by screenshot); outline colour is now mid purple `#7b68d8`
- [x] Pedometer: DeviceMotion accelerometer peak detection (>11.4 m/s², re-arm <10.6, ≥280 ms gap), Enable button, iOS `requestPermission` flow, Off/On/Denied/Unsupported states
- [x] Step-gated evolution ONLY: 200 / 700 / 1700 effective steps; time/age/feeds never evolve (covered by interact test: 200 ticks at 0 steps stays an egg, Cool stays 0)
- [x] Fitness dashboard: steps today/total, distance (×0.7 m), calories (×0.04 kcal), 2000-step daily goal + bar, day streak (counted at goal crossing, rollover only breaks it)
- [x] Step persistence + v1 migration: steps/weight/Cool inputs in `ghostchi-v1`; old saves keep their stage, counters start at 0
- [x] Demo steps: clearly labelled "Add 50 demo steps" button, counted separately (`demoSteps`), UI + README state real evolution uses the phone motion sensor
- [x] Weight system: feed +1 per meal, 100 steps burn 1 (min 3, max 20); Weight ≥ 10 → Chubby form (own sprite, slow float, chubby speech); chubby fades 2× as fast when hungry; warnings before death (weak/limp at hunger ≤15, too heavy at weight ≥12)
- [x] Cool: stage base (0/10/30/55) + effective steps ÷ 50 (max +45); Elder with Cool ≥ 70 gets shades + cloak + aura sparkles (1/2/3/5 at Cool 20/40/60/80)
- [x] Popularity: fans = floor(total steps ÷ 200) + stage bonus (1/5/10); hearts (1–5), fan count, titles First Fan (1) → Town Favourite (5) → Ghost Idol (15) → Ghost Legend (30); mini fan-ghost sprites at 5+ fans
- [x] Walking milestones (once each): 500 steps +3 treats + Golden Sneakers; 1000 steps +5 treats + Star Hairpin; 1700 steps +8 treats + Cool Shades; accessories drawn onto the sprite
- [x] Death + revive updated: revive returns Baby Ghost at weight 6 and resets the evolution baseline, so it must walk again to re-evolve
- [x] MCP updated: evolution chart + care guide now carry step thresholds, weight, Cool/fans, milestones
- [x] Tests extended: `tests/interact.html` iframe harness (no jsdom) — sprite rows 16 chars, canvas non-blank per stage, no evolution from time alone, evolution at 200/700/1700 steps, weight up on feeding / down on walking, Cool/fans growth, demo steps, pedometer UI, persistence across reload, death + revive, game still works; `tests/smoke.mjs` runs it in headless Chrome and checks the fitness/popularity UI renders
- [x] Docs updated: README.md, KIRO_USAGE.md, .kiro/INDEX.md, steering product/tech
- [ ] Devpost submission (parent, after review): Devpost account, GitHub push, live URL, demo video < 3 min on public YouTube — English narration, actual app screen recording (user's Google login needed for the YouTube upload)
- [ ] Real phone walk test (human): enable the pedometer on a phone, walk, confirm steps count and evolution trigger
- [ ] Next iteration in a logged-in Kiro CLI session: run the spec through Kiro chat/Crew once login is done (human step, pending)

## v3 — Walk Points + Power Up shop, no mini-games (done, verified by `node tests/smoke.mjs`)
- [x] Walk Points: 1 WP per 10 effective steps via the `pointsGranted` watermark (reloads never double-pay); +20 bonus the first time the 2000-step daily goal is reached each day (`goalBonusDate`); balance shown in the fitness dashboard and the shop; persists in `ghostchi-v1`
- [x] Power Up shop: six permanent upgrades with level, cost, and visible effect — Strong Heart 20 WP max 3 (max Hunger +10/level), Happy Soul 20 WP max 3 (Happiness decays 15% slower/level), Long Stride 30 WP max 2 (+1 treat per 100 steps/level), Swift Feet 30 WP max 2 (+1 WP per 100 steps/level), Cool Aura 40 WP max 2 (+10 Cool/level), Second Chance 50 WP max 1 (revive for 1 treat instead of 3); costs scale +50% per level already bought; buttons disable when unaffordable or maxed; every purchase is logged
- [x] Treats from walking: +1 treat per 100 effective steps (base) via the `stepBlocks` watermark; Long Stride adds +1 per block per level; revival resets both watermarks so a revived ghost re-earns for new steps only
- [x] Growth paths: each upgrade belongs to a path (Sturdy, Cheerful, Efficient Walker, Cool Star, Lucky Survivor); the path with the most levels bought is shown in the pet meta-grid and under the shop balance, with a one-line blurb — how long you walk and what you spend points on visibly decides how the ghost grows up
- [x] Mini-games removed entirely: Candy Catch (v1–v2) deleted from code, UI, CSS, tests, docs, and the MCP care guide; Lucky Charm removed from the shop (its effect only made sense for the game); no new mini-game added
- [x] v2 → v3 migration: old saves get starting balance floor(effective steps ÷ 10) with the watermark set, and `stepBlocks` set to the blocks already walked (no retroactive treats); unknown upgrade ids are dropped on load
- [x] `clamp()` no longer rounds: stats stay fractional between ticks so small effects (Happy Soul's 15% slower decay) are real; display code rounds
- [x] Tests extended: interact harness now covers points accrual + no double-pay on reload, daily-goal bonus exactly once, each shop purchase's exact cost and effect, unaffordable/maxed/unknown/refused buys, disabled shop buttons, growth-path display, treats from walking, absence of any mini-game UI, and v2 migration (balance + watermark, no retroactive treats); `tests/smoke.mjs` checks the shop renders all six upgrades and the MCP care guide has no mini-game
- [x] Docs updated: README.md, KIRO_USAGE.md, .kiro/INDEX.md, steering product/tech/structure, MCP care guide
- [ ] Devpost submission (parent, after review): Devpost account, GitHub push, live URL, demo video < 3 min on public YouTube — English narration, actual app screen recording (user's Google login needed for the YouTube upload). NOTE: the video subagent's capture was made from the v2 app with Candy Catch — re-capture from this v3 build before submitting, or the video will show a removed feature.
- [ ] Real phone walk test (human): enable the pedometer on a phone, walk, confirm steps count and evolution trigger
- [x] Next iteration in a logged-in Kiro CLI session: footer credit line and CSS added in the first logged-in Kiro CLI 3.6.2 session (2026-12-04); KIRO_USAGE.md updated

## Cut scope (deliberate, v3)
- No backend / accounts / multiplayer.
- No HealthKit / Google Fit integration — DeviceMotion only.
- No separate sound files — WebAudio bleeps only.
- No mini-games of any kind — deliberate: walking is the whole game.
- Evolution thresholds are intentionally short (200/700/1700 steps) so a
  judge can see evolution inside a 3-minute demo video (a real
  Tamagotchi pace would hide the feature). Demo steps exist for the same
  reason on desktops, and are labelled as testing-only.
