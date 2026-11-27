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
