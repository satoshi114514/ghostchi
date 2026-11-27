# Product steering — Ghostchi

Ghostchi resurrects the 1996 Tamagotchi as a haunted browser pet.
The player adopts a little ghost, keeps it fed, happy, clean and rested,
and watches it evolve from an egg into an Elder Phantom.

Tone: spooky-cute, never scary. English UI. The ghost is a friend, not a
monster. Death is gentle: a neglected ghost becomes a wandering spirit
that can always be called home.

Rules for every change:
- The pet must always be visible and its needs always legible (bars + numbers).
- Every action must give immediate feedback: stat change, speech, log entry.
- Never trap the player: revive must always be possible. Treats come
  from walking (1 per 100 steps), so a wandering spirit with 0 treats
  can always earn its way home; the revive itself costs 3 treats
  (1 with Second Chance).
- No paywalls, no accounts, no tracking. The pet lives in the player's browser.
- Keep the scope shippable: cut, don't half-build.

## v2 — fitness framing (added 2026-11-27)
- Walking is the core verb: evolution, weight loss, Cool and fans all
  come from real steps. Waiting alone must never progress the pet.
- Every number the player sees must be legible and checkable: steps to
  evolve, weight balance (+1 per meal, −1 per 100 steps), Cool formula,
  fan formula, milestone rewards.
- Demo steps are always labelled as testing-only, in the UI and the docs.
  Never add steps silently.
- The ghost must stay cute even when fat or dead: chubby is round and
  slow, death is a gentle wandering spirit that can always come home.

## v3 — points, shop, growth paths, no mini-games (added 2026-11-27)
- Walking is the only way to earn: 1 Walk Point per 10 steps (+20 for
  the daily goal), 1 treat per 100 steps. There are no mini-games.
- Spending points is the second half of the game: six permanent
  upgrades in the Power Up shop, each pushing the ghost down a
  different growth path (Sturdy, Cheerful, Efficient Walker, Cool
  Star, Lucky Survivor). How long you walk, and what you spend
  points on, must visibly decide how the ghost grows up — the path
  is shown in the UI, not hidden in a formula.
