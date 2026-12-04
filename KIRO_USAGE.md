# How Kiro was used — Ghostchi (Kiroween 2026, Resurrection)

This is the honest write-up for the Devpost submission. It says what was
done in Kiro, and what was not.

## What Kiro is, in this project

Ghostchi was built spec-first, the way Kiro is designed to be used:
write the spec, let the spec drive the build, and keep the Kiro artefacts
in the repo so a judge can see the process, not just the result.

## Surfaces used

### 1. Specs — `.kiro/specs/ghostchi/`
- `requirements.md` — user stories with acceptance criteria (dot-art
  sprites, pedometer-gated evolution, fitness dashboard, weight,
  Cool/fans, milestones, hatch, care, death/revival, Walk Points,
  Power Up shop, growth paths, mood, persistence).
- `design.md` — architecture (plain HTML/CSS/JS, no backend), the
  localStorage data model, the 16x16 sprite maps, the step-detection
  algorithm, the step-gated evolution state machine, the 5-second
  tick, and how the game and sound work.
- `tasks.md` — a checkbox list. Only work that was actually built and
  verified is marked done; the Devpost submission steps are left open
  for the human reviewer. Cut scope is recorded there, not hidden.

The spec came first: the evolution thresholds (200 / 700 / 1700 steps),
the death rule (Hunger 0 for 6 ticks), the weight balance (+1 per meal,
−1 per 100 steps), the Cool/fans formulas, the milestone rewards, the
three foods and their exact stat effects, and the Walk Points / shop /
treats rules (1 WP per 10 steps, +20 daily-goal bonus, +1 treat per
100 steps, six upgrades with +50% cost scaling) were all written in
the spec before the code that implements them.

### v3: what changed, and why
The user asked for two more things after v2: walking should earn
points that strengthen the pet, and there should be no mini-games at
all — not even the existing Candy Catch. The spec was updated first
(requirements → design → tasks), then the code:
- Walk Points (1 per 10 steps, watermarked so reloads never
  double-pay; +20 once a day for hitting the 2000-step goal) and a
  six-upgrade Power Up shop with +50% cost scaling per level;
- treats now come from walking (1 per 100 steps, base), so the
  feeding economy still closes without a game — and a wandering
  spirit with 0 treats can always walk its way home, so revive is
  never a soft-lock;
- Lucky Charm was removed with the game (its effect only made sense
  there) and replaced by Long Stride (+1 treat per 100 steps/level);
  Swift Feet became a points accelerator (+1 WP per 100 steps/level);
- each upgrade belongs to a growth path (Sturdy, Cheerful, Efficient
  Walker, Cool Star, Lucky Survivor), shown in the UI, so how long
  you walk and what you spend points on visibly decides how the
  ghost grows up;
- Candy Catch was deleted entirely — game code, buttons and panel,
  CSS, harness section, and every doc mention — not just hidden.
  A v2 save migrates with floor(effective steps ÷ 10) Walk Points
  and its 100-step block watermark set, so old pets are neither
  cheated nor reset, and get no retroactive treats.

### v2: what changed, and why
The user asked for two things after v1: real dot-art characters, and
evolution that requires actually walking — framed as a fitness app.
A follow-up added the full loop: no walking makes the ghost fat (and
eventually dead), walking makes it cool and popular. The spec was
updated first (requirements → design → tasks), then the code:
- the inline-SVG ghost became six 16x16 pixel-maps on a canvas;
- evolution stopped reading age/feeds/plays and now reads steps only
  (the interact harness proves 200 ticks at 0 steps evolve nothing);
- weight, Cool, fans, titles and milestones were added as derived
  systems with the exact numbers in the spec, so a judge can check
  them against the code.

### 2. Steering — `.kiro/steering/`
- `product.md` — spooky-cute tone, never trap the player, no accounts
  or tracking. This is what forced the fix that treats come from
  walking: without it, a dead ghost with fewer than 3 treats could
  never be revived. (In v1–v2 the same rule was served by keeping
  Candy Catch open to wandering spirits; v3 removed the game and
  moved the escape hatch to walking itself.)
- `tech.md` — plain files, no runtime network dependencies, `node --check`
  before any commit, accessible buttons and live regions.
- `structure.md` — where every file lives and why.

### 3. Hooks — `.kiro/hooks/`
- `lint-on-save.json` — runs `node --check` on saved JavaScript files.
- `test-on-stop.json` — runs `node tests/smoke.mjs` when an agent
  session stops, so a broken build is caught at the end of a session,
  not at submission time.

### 4. MCP — `.kiro/settings/mcp.json` + `mcp-server/server.js`
A small local MCP server, dependency-free, speaking stdio JSON-RPC.
It exposes three tools:
- `ghostchi_care_guide` — feeding, play, clean, sleep, death, revival,
  plus the weight rule, Cool/fans formulas, and walking milestones
- `ghostchi_evolution_chart` — the four stages and the step counts each
  needs (200 / 700 / 1700)
- `ghostchi_speech_lines` — spooky-cute lines by mood

It deliberately does **not** read the browser's `localStorage`, so it
never claims live pet state it cannot see. The config says so in plain
text. The server is testable: pipe a `tools/list` request into
`node mcp-server/server.js` and it answers.

### 5. Custom agent — `.kiro/agents/ghostchi-caretaker.json`
`ghostchi-caretaker` answers pet-care questions from the MCP tools,
proposes changes as spec updates first, and never invents live pet state.

## How spec-driven development shaped the build

- **The spec caught a soft-lock.** Writing the death rule down made it
  obvious that a ghost dying with fewer than 3 treats had no way back.
  The fix (treats come from walking, so a spirit can always earn its
  way home) came from the spec, not from playtesting after the fact.
- **Thresholds were chosen for a demo, on purpose.** Evolution at 200 /
  700 / 1700 steps is in the spec as a deliberate choice, so a judge can
  see a full evolution arc inside a 3-minute demo video. A "realistic"
  Tamagotchi pace would have hidden the feature from the judges. Demo
  steps exist for the same reason on desktops, and are labelled as
  testing-only — never silent.
- **The screenshot caught an invisible sprite.** The v2 pixel ghost
  rendered as a white blob because near-black outlines vanished against
  the dark stage. The fix (mid-purple outlines) came from looking at
  the headless-Chrome screenshot, and is recorded in the spec.
- **The cut list is part of the deliverable.** No backend, no accounts,
  no HealthKit/Google Fit (DeviceMotion only), no mini-games of any
  kind — recorded in `tasks.md` instead of left half-built.

## How this differs from vibe coding

Vibe coding would have started with "make a ghost pet game" and kept
prompting until something looked right. This build started with
acceptance criteria ("Hunger 0 for 6 ticks → wandering spirit"),
a data model, and a state machine — and the code was checked against
them with `node --check` and a headless smoke test (`tests/smoke.mjs`)
that loads the app in Chrome and verifies the pet, stats, shop, and log
all render.

## What was NOT done in Kiro CLI — stated plainly (true until 2026-12-04, now superseded)

- Kiro CLI **3.6.2** is installed on the build VM at
  `~/.local/bin/kiro-cli` (verified with `kiro-cli --version`).
- **CLI login was a human step still pending at the time this was written.**
  Logging in needed a Google / GitHub / Builder ID sign-in that only the
  human could do. That login was completed on 2026-12-04; see the section
  below for what was done in the first logged-in session.
- The `.kiro/` artefacts in this repo were therefore authored
  spec-first in that earlier session, following Kiro's spec / steering /
  hooks / MCP / agent layout, so the next iteration — once login was
  done — could run inside Kiro CLI against the same specs.
- Nothing in this repo claims otherwise. The demo video and the
  Devpost submission are also still to be done by the human/parent.

## First logged-in Kiro CLI session — 2026-12-04

- The human completed **Builder ID login** for Kiro CLI 3.6.2, making
  this the first work produced inside an authenticated Kiro CLI chat
  session on this machine.
- **`index.html`** gained a footer credit line: `Built with Kiro — Kiroween 2026`,
  added as a `<div class="kiro-credit">` inside the app shell.
- **`styles.css`** gained the matching `.kiro-credit` rule, styling the
  credit line to fit the spooky-cute theme without affecting gameplay layout.
- The `tasks.md` item **"Next iteration in a logged-in Kiro CLI session"**
  was marked done.
