# Ghostchi — Tasks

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
- [ ] Devpost submission (parent, after review): Devpost account, GitHub push, live URL, demo video < 3 min on public YouTube
- [ ] Next iteration in a logged-in Kiro CLI session: run the spec through Kiro chat/Crew once login is done (human step, pending)

## Cut scope (deliberate, v1)
- No backend / accounts / multiplayer.
- No in-game shop beyond the three foods.
- No separate sound files — WebAudio bleeps only.
- Evolution thresholds are intentionally short (egg 30 s, Lil' Haunt ~2 min,
  Elder ~5 min) so a judge can see evolution inside a demo session.
