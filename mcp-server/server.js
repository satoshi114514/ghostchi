#!/usr/bin/env node
/* Ghostchi MCP server — tiny, dependency-free, stdio JSON-RPC (MCP 2024-11-05).
   It does NOT claim live browser state: the pet lives in the browser's
   localStorage, which this server cannot see. It exposes the game's
   reference data (care guide, evolution chart, speech lines) so a Kiro
   agent can answer care questions and plan builds without guessing.
   Run: node mcp-server/server.js   (stdio)
   Test: echo '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | node mcp-server/server.js
*/
'use strict';
const readline = require('readline');

const CARE_GUIDE = [
  'Feed: Ghost Candy costs 1 treat (+18 Hunger, +8 Happiness). Soul Soup costs 2 (+25 Hunger, +12 Spook). Pumpkin Pie costs 2 (+20 Hunger, +12 Happiness). Every meal adds +1 Weight.',
  'Walk: the pedometer (DeviceMotion) counts real steps. Every 100 steps burn 1 Weight. Evolution needs steps only — time alone never evolves.',
  'Play: +12 Happiness, -8 Energy. Clean: restores Cleanliness to 100, +6 Happiness.',
  'Sleep: Energy +4 per tick, other stats decay slowly. Wake the ghost to feed or play.',
  'Danger: Hunger at 0 for 6 ticks (30s) kills the ghost; it becomes a wandering spirit. A chubby ghost fades twice as fast. Revive costs 3 treats and returns it as a Baby Ghost that must walk again to re-evolve.',
  'Earn treats in Candy Catch: each candy/soul caught is +1 treat. Spiders cost 1 point.',
  'Cool = stage base (Egg 0, Baby 10, Lil 30, Elder 55) + steps/50 (max +45). Fans = total steps/200 + stage bonus (Baby 1, Lil 5, Elder 10). Titles: First Fan (1), Town Favourite (5), Ghost Idol (15), Ghost Legend (30).',
  'Walking milestones: 500 steps +3 treats + Golden Sneakers; 1000 steps +5 treats + Star Hairpin; 1700 steps +8 treats + Cool Shades.',
];
const EVOLUTION = [
  { stage: 'Egg', needs: 'Walk 200 steps (effective steps only)' },
  { stage: 'Baby Ghost', needs: 'Walk 700 total effective steps' },
  { stage: "Lil' Haunt", needs: 'Walk 1700 total effective steps' },
  { stage: 'Elder Phantom', needs: 'Final form. Keep walking to stay cool and popular.' },
];
const SPEECH = {
  hungry: 'My tummy is rumbling like a haunted house door…',
  happy: 'Boo! You are the best haunter a ghost could ask for.',
  spooky: 'OooooOOOooo! Did that scare you? It scared me a little.',
  sleepy: 'Yaaawn… my eyelids feel like heavy curtains.',
};

function send(obj) { process.stdout.write(JSON.stringify(obj) + '\n'); }
function result(id, res) { send({ jsonrpc: '2.0', id, result: res }); }
function textResult(id, text) {
  result(id, { content: [{ type: 'text', text }], structuredContent: { text } });
}
function handle(msg) {
  if (!msg || typeof msg !== 'object') return;
  const { id, method, params } = msg;
  if (method === 'initialize') {
    return result(id, {
      protocolVersion: '2024-11-05',
      capabilities: { tools: {} },
      serverInfo: { name: 'ghostchi-mcp', version: '1.0.0' },
    });
  }
  if (method === 'notifications/initialized' || method === 'notifications/cancelled') return;
  if (method === 'ping') return result(id, {});
  if (method === 'tools/list') {
    return result(id, {
      tools: [
        { name: 'ghostchi_care_guide', description: 'How to care for a Ghostchi pet: feeding, play, clean, sleep, death and revival.', inputSchema: { type: 'object', properties: {} } },
        { name: 'ghostchi_evolution_chart', description: 'Evolution stages Egg -> Baby Ghost -> Lil Haunt -> Elder Phantom and what each stage needs.', inputSchema: { type: 'object', properties: {} } },
        { name: 'ghostchi_speech_lines', description: 'Example spooky-cute speech lines by mood.', inputSchema: { type: 'object', properties: { mood: { type: 'string', description: 'hungry | happy | spooky | sleepy' } } } },
      ],
    });
  }
  if (method === 'tools/call') {
    const name = params && params.name;
    const args = (params && params.arguments) || {};
    if (name === 'ghostchi_care_guide') return textResult(id, CARE_GUIDE.join('\n'));
    if (name === 'ghostchi_evolution_chart') return textResult(id, EVOLUTION.map((e) => e.stage + ': ' + e.needs).join('\n'));
    if (name === 'ghostchi_speech_lines') {
      const mood = SPEECH[args.mood] ? args.mood : 'happy';
      return textResult(id, mood + ': ' + SPEECH[mood]);
    }
    return send({ jsonrpc: '2.0', id, error: { code: -32602, message: 'Unknown tool: ' + name } });
  }
  if (id !== undefined) send({ jsonrpc: '2.0', id, error: { code: -32601, message: 'Method not found: ' + method } });
}

const rl = readline.createInterface({ input: process.stdin, terminal: false });
rl.on('line', (line) => {
  if (!line.trim()) return;
  try { handle(JSON.parse(line)); } catch (e) { /* ignore malformed line */ }
});
