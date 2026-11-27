# Tech steering — Ghostchi

- Plain HTML / CSS / JS. No framework, no build step, no bundler required
  to run. `index.html` opens directly or via any static server.
- No runtime network dependencies: no external images, fonts, CDNs, or APIs.
  Pet art is inline SVG drawn in code; sound is WebAudio oscillators.
- State in `localStorage` under `ghostchi-v1` only. No cookies, no backend.
- Node 22+ for tooling only (syntax check, MCP server). The app itself
  must run in a plain browser.
- Before any commit: `node --check app.js` and `node --check mcp-server/server.js`
  must pass; the app must load in headless Chrome with no console errors.
- Accessibility: buttons are real `<button>`s, stats have text values,
  speech uses `aria-live="polite"`, game items are focusable buttons.
- Do not add dependencies without a reason written in the spec.

## v2 — dot art + pedometer (added 2026-11-27)
- Pet art is 16x16 pixel-maps drawn in code to a canvas
  (`image-rendering: pixelated`). No external images, fonts, CDNs, or APIs.
  Every sprite row must be exactly 16 chars (checked by the interact harness).
- Steps come from DeviceMotion only (accelerometer peak detection). No
  HealthKit / Google Fit: this is a static page, not a native app.
- State stays in `localStorage` under `ghostchi-v1` only. Old saves must
  migrate without wiping the pet.
