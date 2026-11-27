#!/usr/bin/env node
/* Ghostchi smoke test — plain Node + system Chrome, no test framework.
   Run from the repo root: node tests/smoke.mjs
   Checks: JS syntax, required files, MCP server answers tools/list,
   app loads in headless Chrome with no obvious failure (pet SVG renders,
   stats render, localStorage key is referenced). Exits non-zero on failure.
*/
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const exec = promisify(execFile);
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
let failures = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? ' — ' + extra : ''}`);
  if (!ok) failures += 1;
};

const mustExist = [
  'index.html', 'styles.css', 'app.js', 'README.md', 'LICENSE',
  '.gitignore', 'KIRO_USAGE.md',
  '.kiro/specs/ghostchi/requirements.md', '.kiro/specs/ghostchi/design.md',
  '.kiro/specs/ghostchi/tasks.md', '.kiro/steering/product.md',
  '.kiro/steering/tech.md', '.kiro/steering/structure.md',
  '.kiro/hooks/lint-on-save.json', '.kiro/hooks/test-on-stop.json',
  '.kiro/settings/mcp.json', '.kiro/agents/ghostchi-caretaker.json',
  '.kiro/INDEX.md', 'mcp-server/server.js',
];
for (const f of mustExist) check(`exists ${f}`, fs.existsSync(path.join(root, f)));

const gitignore = fs.readFileSync(path.join(root, '.gitignore'), 'utf8');
const gitignoreRules = gitignore.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
check('.gitignore does not ignore .kiro', !gitignoreRules.some((r) => r === '.kiro' || r === '.kiro/' || r === '/.kiro'));

for (const f of ['app.js', 'mcp-server/server.js']) {
  try { await exec('node', ['--check', path.join(root, f)]); check(`node --check ${f}`, true); }
  catch (e) { check(`node --check ${f}`, false, e.message); }
}
for (const f of ['.kiro/hooks/lint-on-save.json', '.kiro/hooks/test-on-stop.json', '.kiro/settings/mcp.json', '.kiro/agents/ghostchi-caretaker.json']) {
  try { JSON.parse(fs.readFileSync(path.join(root, f), 'utf8')); check(`valid JSON ${f}`, true); }
  catch (e) { check(`valid JSON ${f}`, false, e.message); }
}

// MCP server: tools/list over stdio
try {
  const { spawn } = await import('node:child_process');
  const mcp = await new Promise((resolve, reject) => {
    const p = spawn('node', [path.join(root, 'mcp-server/server.js')], { stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '';
    p.stdout.on('data', (d) => { out += d; });
    p.on('error', reject);
    p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) + '\n');
    p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'ghostchi_evolution_chart', arguments: {} } }) + '\n');
    p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'ghostchi_care_guide', arguments: {} } }) + '\n');
    setTimeout(() => { p.kill(); resolve(out); }, 1500);
  });
  check('MCP tools/list returns ghostchi tools', mcp.includes('ghostchi_care_guide') && mcp.includes('ghostchi_evolution_chart'));
  check('MCP evolution tool answers', mcp.includes('Elder Phantom'));
  check('MCP care guide covers Walk Points + shop', mcp.includes('Walk Points') && mcp.includes('Power Up shop') && mcp.includes('Long Stride'));
  check('MCP care guide has no mini-game', !mcp.includes('Candy Catch'));
} catch (e) { check('MCP server', false, e.message); }

// Serve the app and load it in headless Chrome
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
try {
  const { stdout } = await exec('google-chrome', [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--virtual-time-budget=3000',
    '--dump-dom', `http://127.0.0.1:${port}/index.html`,
  ], { timeout: 60000, maxBuffer: 10 * 1024 * 1024 });
  check('headless Chrome renders pixel canvas', stdout.includes('<canvas id="petCanvas"'));
  check('headless Chrome renders stats', stdout.includes('hungerBar') && stdout.includes('Hunger'));
  check('headless Chrome renders weight + cool bars', stdout.includes('weightBar') && stdout.includes('coolBar'));
  check('headless Chrome renders fitness dashboard', stdout.includes('Fitness') && stdout.includes('fitStepsToday') && stdout.includes('Enable pedometer'));
  check('headless Chrome renders popularity', stdout.includes('Popularity') && stdout.includes('popHearts'));
  check('headless Chrome renders Walk Points + shop', stdout.includes('Power Up') && stdout.includes('Walk Points') && stdout.includes('shopItems'));
  check('headless Chrome renders growth path + log', stdout.includes('pathLine') && stdout.includes('Haunt log'));
  check('headless Chrome has no mini-game', !stdout.includes('Candy Catch') && !stdout.includes('gameArea'));
  check('headless Chrome renders all six upgrades', ['Strong Heart', 'Happy Soul', 'Long Stride', 'Swift Feet', 'Cool Aura', 'Second Chance'].every((n) => stdout.includes(n)));
  check('no external http(s) asset in index.html', !/src="https?:|href="https?:\/\/(?!www\.w3\.org)/.test(fs.readFileSync(path.join(root, 'index.html'), 'utf8')));
} catch (e) { check('headless Chrome load', false, String(e.message).slice(0, 300)); }

// Interaction test: the harness page drives the app in an iframe and
// writes PASS/FAIL lines into its DOM (steps, evolution, weight, cool,
// fans, persistence, death/revive, Walk Points, shop, migration).
// No jsdom needed.
try {
  const { stdout } = await exec('google-chrome', [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--virtual-time-budget=20000',
    '--dump-dom', `http://127.0.0.1:${port}/tests/interact.html`,
  ], { timeout: 120000, maxBuffer: 10 * 1024 * 1024 });
  const fails = [...stdout.matchAll(/FAIL\s+(.+?)(?: — |<)/g)].map((m) => m[1]);
  check('interact harness: all checks passed', stdout.includes('INTERACT: all checks passed'), fails.length ? fails.join(' | ') : '');
} catch (e) { check('interact harness', false, String(e.message).slice(0, 300)); }
server.close();

console.log(failures === 0 ? '\nSMOKE: all checks passed' : `\nSMOKE: ${failures} check(s) failed`);
process.exit(failures === 0 ? 0 : 1);
