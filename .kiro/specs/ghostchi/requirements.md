# Ghostchi — Requirements (v3)

Resurrection category, Kiroween 2026. Resurrect the 1996 Tamagotchi virtual
pet as a modern browser pet with a Halloween twist: the pet is a little
ghost. **v2 frames it as a fitness app: walking is how you raise and
evolve your ghost.**

## User stories

### Dot-art character
- As a player, my ghost is real pixel art, so it looks like a 1990s pet.
  - Acceptance: each stage has a distinct 16x16 string pixel-map with a
    small palette, rendered to a `<canvas>` with `image-rendering:
    pixelated`. Stages: Egg, Baby Ghost, Lil' Haunt, Elder Phantom,
    Wandering Spirit (dead), and a Chubby form. Two animation frames
    (eyes open / blink + bob) make the pet feel alive. No external
    images or fonts at runtime.

### Core pet loop
- As a player, I can hatch a ghost from an egg, so the pet has a beginning.
  - Acceptance: a new visitor sees a pixel egg; it becomes a Baby Ghost
    only after 200 real steps (see pedometer below).
- As a player, I can see Hunger / Happiness / Energy / Spook /
  Cleanliness / Weight / Cool as numbers and bars, so I know what my
  ghost needs.
  - Acceptance: all stats render with numbers and bars, update on every
    action and tick.
- As a player, I can feed, play with, clean, and put my ghost to sleep,
  so I can keep it alive.
  - Acceptance: each action changes the documented stats, plays a sound
    only when sound is on, writes a log entry, and persists.

### Pedometer-gated evolution (fitness)
- As a player, my ghost evolves only when I actually walk, so the app
  is a fitness app, not a waiting game.
  - Acceptance: steps come from the device pedometer
    (`DeviceMotionEvent`, accelerometer-magnitude peak detection).
    Thresholds on effective steps (total minus the revive baseline):
    Egg → Baby Ghost at 200, Baby → Lil' Haunt at 700, Lil' → Elder
    Phantom at 1700. Time/age alone NEVER evolves the pet. The UI shows
    "X / Y steps to evolve" with a progress bar and a locked message
    while the goal is unmet.
- As a player, I can enable the pedometer and see its state, so I know
  whether steps are being counted.
  - Acceptance: an "Enable pedometer" button; iOS
    `DeviceMotionEvent.requestPermission` flow; states Off / On /
    Denied / Unsupported are shown in plain words.
- As a player, I can preview evolution on a desktop without a motion
  sensor, so judges can still see the feature.
  - Acceptance: a clearly labelled "Add 50 demo steps" button. The UI
    and README state honestly that real evolution uses the phone's
    motion sensor and demo steps are for testing only. Demo steps are
    counted separately and never added silently.
- As a player, I can see my fitness numbers, so walking feels rewarding.
  - Acceptance: today's steps, total steps, distance today
    (steps × 0.7 m), calories today (steps × 0.04 kcal), a 2000-step
    daily goal with a progress bar, and a day streak for goal days.
  - Acceptance: steps persist across reloads in localStorage
    (`ghostchi-v1`); a v1 save migrates gracefully (old pets keep their
    stage, step counters start at 0).

### Weight — no walking makes you fat
- As a player, feeding has a cost beyond treats, so overfeeding matters.
  - Acceptance: every meal is Weight +1. Every 100 walked steps burn
    1 Weight (minimum 3). Weight is shown as a number and a bar.
- As a player, I can see when my ghost gets fat, so the consequence is
  legible.
  - Acceptance: Weight ≥ 10 shows the Chubby form — a distinct round,
    heavy pixel sprite, slower float animation, and "Huff… so heavy…"
    speech lines.
- As a player, neglect plus no walking can kill my ghost, so the stakes
  are real.
  - Acceptance: Hunger 0 for 6 ticks → wandering spirit state, actions
    disabled except revive; a chubby ghost fades twice as fast
    (2 neglect ticks per tick). Before death the status line warns
    ("weak and limp", "too heavy to float"). Revive costs 3 treats,
    returns a Baby Ghost slimmed to weight 6, and resets the evolution
    baseline so it must walk again to re-evolve. Revive is never a
    soft-lock: treats come from walking, so a spirit with 0 treats can
    walk 100 steps and earn its way home.

### Cool and popularity — walking makes you cool and loved
- As a player, walking makes my ghost cooler, so exercise is rewarded.
  - Acceptance: Cool = stage base (Egg 0, Baby 10, Lil' 30, Elder 55)
    + effective steps ÷ 50 (max +45), 0–100, shown as a bar. An Elder
    Phantom with Cool ≥ 70 gets the cool look: sunglasses, cloak, and
    an aura of sparkles that grows with Cool (1 at 20, 2 at 40, 3 at
    60, 5 at 80).
- As a player, walking earns fans, so my ghost becomes popular.
  - Acceptance: fans = floor(total steps ÷ 200) + stage bonus
    (Baby 1, Lil' 5, Elder 10). Shown as hearts (1–5), a fan count,
    and a title: First Fan (1) → Town Favourite (5) → Ghost Idol
    (15) → Ghost Legend (30). At 5+ fans, mini fan-ghost sprites
    appear on the stage with hearts.
- As a player, I get rewards for walking milestones, so long walks pay.
  - Acceptance: 500 steps → +3 treats + Golden Sneakers accessory;
    1000 steps → +5 treats + Star Hairpin; 1700 steps → +8 treats +
    Cool Shades. Each fires once, is logged, and the accessory is
    drawn onto the pixel sprite.

### Walk Points + Power Up shop (v3)
- As a player, walking earns Walk Points, so exercise buys permanent
  strength for my ghost.
  - Acceptance: 1 Walk Point per 10 effective steps, paid through a
    watermark (`pointsGranted`) so a reload never double-pays; +20
    bonus the first time the 2000-step daily goal is reached each day
    (tracked by `goalBonusDate`, never twice). The balance shows in
    the fitness dashboard and the shop, and persists in `ghostchi-v1`.
    A v2 save migrates with starting balance floor(effective steps
    ÷ 10) and the watermark set to the same value.
- As a player, I can spend Walk Points on permanent upgrades, so
  walking choices shape my ghost.
  - Acceptance: a "Power Up" panel with six upgrades, each with level,
    cost, and a visible effect. Strong Heart 20 WP, max 3 (max Hunger
    +10/level); Happy Soul 20 WP, max 3 (Happiness decays 15% slower
    /level); Long Stride 30 WP, max 2 (+1 treat per 100 steps/level);
    Swift Feet 30 WP, max 2 (+1 Walk Point per 100 steps/level); Cool
    Aura 40 WP, max 2 (+10 Cool/level, permanent); Second Chance
    50 WP, max 1 (revive costs 1 treat instead of 3). Each next level
    costs base × 1.5 per level already bought (rounded to whole WP).
    Buttons are disabled when unaffordable or maxed; every purchase
    writes a Haunt-log entry and persists. All six are reachable by
    walking (1700 steps ≈ 170 WP + bonuses).
- As a player, walking earns treats, so feeding is earned, not free.
  - Acceptance: every 100 effective steps is +1 treat (base), paid
    through a block watermark (`stepBlocks`) so a reload never
    double-pays; Long Stride adds +1 treat per block per level.
    Revival resets the watermark, so a revived ghost re-earns treats
    for new steps only. A v2 save migrates with the watermark set to
    the blocks already walked — no retroactive treats.
- As a player, I can see how my ghost is growing up, so my walking
  and spending choices feel meaningful.
  - Acceptance: each upgrade belongs to a growth path — Sturdy
    (Strong Heart), Cheerful (Happy Soul), Efficient Walker (Long
    Stride + Swift Feet), Cool Star (Cool Aura), Lucky Survivor
    (Second Chance). The path with the most levels bought is shown
    under the shop and next to the pet's name, with a one-line
    description of what that path means; nothing bought yet shows
    "Undecided".

### Mood, speech, atmosphere
- As a player, my ghost talks to me in spooky-cute lines that match its mood,
  so it feels alive.
  - Acceptance: speech changes with hunger, sleep, spook, happiness,
    chubbiness, walking, and death.
- As a player, I can switch day/night (Auto / Day / Night), so the attic
  matches the time.
  - Acceptance: Auto follows the clock (night 18:00–06:00); manual override persists.
- As a player, I can turn sound on and off; it is off by default.
  - Acceptance: WebAudio bleeps only after the player enables sound.

### Persistence and portability
- As a player, my ghost survives a reload, so I can return tomorrow.
  - Acceptance: full state in localStorage under `ghostchi-v1`; reload
    restores name, stage, stats, steps, weight, Cool/fans inputs, and log.
- As a player, I can run the app from any static host with no backend,
  so it is easy to deploy (GitHub Pages).
  - Acceptance: plain HTML/CSS/JS, no build step, no API keys, no external
    images or fonts at runtime.

## Non-goals (v3)
- No accounts, no backend, no multiplayer, no in-app purchases.
- No mini-games of any kind. Candy Catch (v1–v2) was removed entirely
  in v3 — code, UI, tests, and docs — and treats now come from walking.
- No real HealthKit / Google Fit integration: the web pedometer is
  DeviceMotion only. A native step API is out of scope for a static page.
- No YouTube upload in this repo (demo video is made separately for Devpost).
- No Kiro CLI login is claimed: CLI 3.6.2 is installed on the build VM,
  but login is a human step still pending; the `.kiro/` artefacts in this
  repo were authored spec-first in this session (see KIRO_USAGE.md).
