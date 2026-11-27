# .kiro index — Ghostchi

What lives here, and what was built spec-first vs what was not.

## Spec-first (authored in this session, before the code was finished)
- `specs/ghostchi/requirements.md` — user stories + acceptance criteria
  (v3: dot-art sprites, pedometer-gated evolution, fitness dashboard,
  weight, Cool/fans, milestones, Walk Points, Power Up shop, growth
  paths — and no mini-games)
- `specs/ghostchi/design.md` — architecture, data model, sprite maps,
  step-detection algorithm, step-gated state machine, tick, Walk
  Points / shop / treats economy, growth paths
- `specs/ghostchi/tasks.md` — checkbox list; only verified work is marked done
- `steering/product.md`, `steering/tech.md`, `steering/structure.md`

## Kiro surfaces wired in the repo
- `hooks/lint-on-save.json` — `node --check` on saved JS
- `hooks/test-on-stop.json` — runs `node tests/smoke.mjs` on agent stop
- `settings/mcp.json` — local MCP server at `mcp-server/server.js`
  (dependency-free stdio; tools: care guide, evolution chart, speech lines —
  now with step thresholds, weight, Cool/fans, milestones, Walk Points,
  shop, and growth paths; it does NOT read browser localStorage and
  never claims live pet state)
- `agents/ghostchi-caretaker.json` — caretaker agent definition

## Honest status
- Kiro CLI 3.6.2 is installed on the build VM at `~/.local/bin/kiro-cli`
  (verified with `kiro-cli --version`).
- CLI login (Google / GitHub / Builder ID) is a human step still pending,
  so no work in this repo was produced inside a logged-in Kiro CLI
  session. The `.kiro/` artefacts above were authored spec-first in this
  session, following the Kiro spec/steering/hooks/MCP/agent layout, and
  the CLI will be used for the next iteration once logged in.
- See `KIRO_USAGE.md` at the repo root for the full Devpost write-up.
