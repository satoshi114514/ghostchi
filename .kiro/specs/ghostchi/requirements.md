# Ghostchi — Requirements

Resurrection category, Kiroween 2026. Resurrect the 1996 Tamagotchi virtual
pet as a modern browser pet with a Halloween twist: the pet is a little ghost.

## User stories

### Core pet loop
- As a player, I can hatch a ghost from an egg, so the pet has a beginning.
  - Acceptance: a new visitor sees an egg; after 6 ticks (30 s) or 2 feeds it
    becomes a Baby Ghost, with a log entry and a speech line.
- As a player, I can see Hunger / Happiness / Energy / Spook / Cleanliness
  as numbers and bars, so I know what my ghost needs.
  - Acceptance: all five stats render 0–100, update on every action and tick.
- As a player, I can feed, play with, clean, and put my ghost to sleep,
  so I can keep it alive.
  - Acceptance: each action changes the documented stats, plays a sound
    only when sound is on, writes a log entry, and persists.
- As a player, my ghost's stats decay in real time, so neglect matters.
  - Acceptance: a 5 s tick decays stats; closing the tab applies capped
    offline decay (max 180 min) on the next visit.

### Evolution and death
- As a player, my ghost evolves Egg → Baby Ghost → Lil' Haunt → Elder Phantom,
  so care is rewarded.
  - Acceptance: Baby at 24 ticks with Happiness 40+ and 2+ plays;
    Lil' Haunt is the next stage; Elder at 60 ticks with Spook 40+.
    Evolution is announced in the log and speech.
- As a player, my ghost can die if Hunger stays at zero, so the stakes are real.
  - Acceptance: Hunger 0 for 6 ticks → wandering spirit state, actions
    disabled except revive and Candy Catch; revive costs 3 treats and
    returns a Baby Ghost.

### Mini-game
- As a player, I can play Candy Catch for 30 seconds to earn treats,
  so feeding is earned, not free.
  - Acceptance: falling candy/souls are clickable for +1 treat each;
    spiders cost 1 point; score, timer, and result are shown; best score persists.

### Mood, speech, atmosphere
- As a player, my ghost talks to me in spooky-cute lines that match its mood,
  so it feels alive.
  - Acceptance: speech changes with hunger, sleep, spook, happiness, and death.
- As a player, I can switch day/night (Auto / Day / Night), so the attic
  matches the time.
  - Acceptance: Auto follows the clock (night 18:00–06:00); manual override persists.
- As a player, I can turn sound on and off; it is off by default.
  - Acceptance: WebAudio bleeps only after the player enables sound.

### Persistence and portability
- As a player, my ghost survives a reload, so I can return tomorrow.
  - Acceptance: full state in localStorage under `ghostchi-v1`; reload
    restores name, stage, stats, treats, and log.
- As a player, I can run the app from any static host with no backend,
  so it is easy to deploy (GitHub Pages).
  - Acceptance: plain HTML/CSS/JS, no build step, no API keys, no external
    images or fonts at runtime.

## Non-goals (v1)
- No accounts, no backend, no multiplayer, no in-app purchases.
- No YouTube upload in this repo (demo video is made separately for Devpost).
- No Kiro CLI login is claimed: CLI 3.6.2 is installed on the build VM,
  but login is a human step still pending; the `.kiro/` artefacts in this
  repo were authored spec-first in this session (see KIRO_USAGE.md).
