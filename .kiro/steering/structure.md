# Structure steering — Ghostchi

```
ghostchi/
  index.html            app shell
  styles.css            theme + layout
  app.js                all logic (state, tick, actions, game, audio, render)
  mcp-server/server.js  dependency-free stdio MCP server
  tests/smoke.mjs       headless smoke test (serves the app, drives Chrome)
  .kiro/
    specs/ghostchi/     requirements.md, design.md, tasks.md
    steering/           product.md, tech.md, structure.md
    hooks/              lint-on-save.json, test-on-stop.json
    settings/mcp.json   MCP wiring for the local server
    agents/             ghostchi-caretaker.json
    INDEX.md            what was built spec-first vs what was not
  README.md  KIRO_USAGE.md  LICENSE  .gitignore
```

- Keep app logic in `app.js` only; do not split it until it exceeds ~800 lines
  or a second page exists.
- Kiro artefacts live under `.kiro/` at the repo root and are never gitignored.
- Tests live under `tests/` and must be runnable with plain Node + the
  system Chrome — no test-framework dependency in v1.
