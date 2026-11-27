/* Ghostchi v3 — the haunted Tamagotchi, resurrected as a FITNESS app.
   Plain JS, no build step, no backend. State lives in localStorage.
   1 tick = 5 seconds of real time = 1 in-game hour.
   v2 changes: real pixel-art sprites on canvas; evolution is gated ONLY
   on real steps from the device pedometer (DeviceMotion); weight, Cool
   and Popularity (fans) turn walking into the whole game.
   v3 changes: walking earns Walk Points (1 per 10 steps + a daily-goal
   bonus), spent in the Power Up shop on permanent upgrades — and
   walking earns treats too (1 per 100 steps), so feeding is earned,
   not free. There are NO mini-games in this app: Candy Catch was
   removed entirely in v3. Each upgrade shapes a different growth
   path, so how a ghost grows depends on how long you walk and what
   you spend your points on. */
'use strict';

const STORAGE_KEY = 'ghostchi-v1';
const TICK_MS = 5000;

/* Step-gated evolution thresholds (effective steps = total - evoBaseline).
   evoBaseline is set on revive so a revived ghost must walk again. */
const EVO_THRESHOLDS = { baby: 200, lil: 700, elder: 1700 };
const DAILY_GOAL = 2000;          // steps per day
const STEP_METRES = 0.7;          // distance per step
const STEP_KCAL = 0.04;           // calories per step
const WEIGHT_FAT = 10;            // weight >= 10 -> chubby form
const WEIGHT_MAX = 20;
const WEIGHT_MIN = 3;
const STEPS_PER_KG = 100;         // 100 walked steps burn 1 weight unit
const MILESTONES = [
  { steps: 500, treats: 3, acc: 'sneakers', label: 'Golden Sneakers' },
  { steps: 1000, treats: 5, acc: 'hairpin', label: 'Star Hairpin' },
  { steps: 1700, treats: 8, acc: 'shades', label: 'Cool Shades' },
];

/* v3: Walk Points (WP). 1 WP per 10 effective steps, +20 WP the first
   time the 2000-step daily goal is reached each day. WP buys permanent
   upgrades in the Power Up shop. Costs scale +50% per level already
   bought (rounded to whole WP). 1700 steps ≈ 170 WP + bonuses, so every
   item below is reachable by walking. No real money, no mini-games.
   Treats are earned by walking too: 1 treat per 100 effective steps
   (base), before any upgrade. Each upgrade has a `path`: the growth
   direction it pushes the ghost toward — how long you walk, and what
   you spend points on, decides how your ghost grows up. */
const POINTS_PER_STEPS = 10;
const GOAL_BONUS_WP = 20;
const REVIVE_BASE_COST = 3;
const TREATS_PER_BLOCK = 1;    // base treats per 100 effective steps
const SHOP = [
  { id: 'heart',  name: 'Strong Heart',  desc: 'Max Hunger +10 per level — a tough ghost that survives neglect',      base: 20, max: 3, path: 'Sturdy' },
  { id: 'soul',   name: 'Happy Soul',    desc: 'Happiness decays 15% slower / level — a cheerful ghost',              base: 20, max: 3, path: 'Cheerful' },
  { id: 'stride', name: 'Long Stride',   desc: '+1 treat per 100 steps walked / level — walking feeds your ghost',     base: 30, max: 2, path: 'Efficient Walker' },
  { id: 'feet',   name: 'Swift Feet',    desc: '+1 Walk Point per 100 steps walked / level — walking pays more',       base: 30, max: 2, path: 'Efficient Walker' },
  { id: 'aura',   name: 'Cool Aura',     desc: '+10 Cool, permanent, per level — a ghost that turns heads',           base: 40, max: 2, path: 'Cool Star' },
  { id: 'chance', name: 'Second Chance', desc: 'Revive costs 1 treat instead of 3 — a ghost that always comes back',  base: 50, max: 1, path: 'Lucky Survivor' },
];
const PATH_BLURBS = {
  Sturdy: 'a tough ghost that shrugs off hunger and neglect.',
  Cheerful: 'a happy ghost that stays in a good mood for longer.',
  'Efficient Walker': 'a walking machine — every step earns more treats and points.',
  'Cool Star': 'a cool ghost that turns heads and gathers fans.',
  'Lucky Survivor': 'a ghost that always finds its way back.',
  Undecided: 'spend Walk Points to shape how it grows.',
};
/* The growth path is the path with the most upgrade levels bought
   (ties go to the first shop item in that path). Nothing bought yet
   means the path is still Undecided. */
function growthPath() {
  const scores = {};
  for (const item of SHOP) scores[item.path] = (scores[item.path] || 0) + upgLevel(item.id);
  let best = 'Undecided';
  let topScore = 0;
  for (const item of SHOP) {
    if (scores[item.path] > topScore) { topScore = scores[item.path]; best = item.path; }
  }
  return best;
}
const FAN_TITLES = [
  { min: 30, title: 'Ghost Legend' },
  { min: 15, title: 'Ghost Idol' },
  { min: 5, title: 'Town Favourite' },
  { min: 1, title: 'First Fan' },
  { min: 0, title: 'No fans yet' },
];
const COOL_BASE = { egg: 0, baby: 10, lil: 30, elder: 55 };

const SPEECH = {
  egg: [
    'Tap-tap… something is moving inside this egg.',
    'It is warm in here. I think I like it already.',
    'Boo? …not yet. Soon. Very soon.',
  ],
  happy: [
    'Boo! You are the best haunter a ghost could ask for.',
    'I feel so floaty and happy today!',
    'Let us haunt the whole neighbourhood — gently.',
    'You fed me AND played with me? Best day ever.',
  ],
  hungry: [
    'My tummy is rumbling like a haunted house door…',
    'A little ghost candy would be lovely. Please?',
    'I am so hungry I could haunt a whole bakery.',
  ],
  sleepy: [
    'Yaaawn… my eyelids feel like heavy curtains.',
    'Just five more minutes of sleep… in the attic.',
    'I need a nap in my little coffin bed.',
  ],
  dirty: [
    'Ectoplasm everywhere. I need a good clean!',
    'I feel all dusty and cobwebby.',
  ],
  spooky: [
    'OooooOOOooo! Did that scare you? It scared me a little.',
    'My spook levels are rising. The moon approves.',
    'I practised my best ghost wail today. Listen: WOOO!',
  ],
  dead: [
    '…I am only a wandering spirit now. Call me home?',
    'It is cold out here between worlds. Revive me?',
  ],
  baby: ['Goo-goo-ga-BOO!', 'I am small, but I am already very spooky.'],
  elder: [
    'I have haunted for many moons, and I have seen things… mostly attics.',
    'An Elder Phantom never rushes. Except toward candy.',
  ],
  chubby: [
    'Huff… so heavy… can we walk? Slowly?',
    'My ectoplasm jiggles when I float. Embarrassing!',
    'I need a walk… a long one… with snacks at the end. No — without snacks.',
  ],
  walking: [
    'Those steps feel great! My ectoplasm is tingling!',
    'Walk with me! Every step makes me cooler.',
    'I can feel myself getting cooler with every step!',
  ],
  cool: [
    'Check out these shades. I am officially cool now.',
    'The other ghosts cannot stop staring. I love it.',
  ],
};

const FOODS = {
  candy: { cost: 1, hunger: 18, happy: 8, spook: 2, clean: 0, label: 'Ghost Candy' },
  soup:  { cost: 2, hunger: 25, happy: 2, spook: 12, clean: 0, label: 'Soul Soup' },
  pie:   { cost: 2, hunger: 20, happy: 12, spook: 3, clean: 0, label: 'Pumpkin Pie' },
};

const STAGES = ['egg', 'baby', 'lil', 'elder'];
const STAGE_LABELS = { egg: 'Egg', baby: 'Baby Ghost', lil: "Lil' Haunt", elder: 'Elder Phantom', spirit: 'Wandering Spirit' };

/* ---------- pixel sprites: 16x16 string maps, drawn to canvas ----------
   Palette: . transparent, K outline, W white, w pale lavender, g elder grey,
   E eye, e eye glint, P pink, G gold, O orange, U purple, R red, B blue,
   X X-eye (dead). 'E' cells are the blinkable eyes. */
const PALETTE = {
  // K is the outline / eye colour: a mid purple, so outlines stay
  // visible against the dark stage background (near-black was invisible).
  K: '#7b68d8', W: '#ffffff', w: '#d9ccff', g: '#c9b8f0',
  E: '#7b68d8', e: '#ffffff', P: '#ff6ec7', G: '#ffd166',
  O: '#ff9f1c', U: '#a78bfa', R: '#ff5d73', B: '#6ec6ff', X: '#1a1033',
};
const GHOST_BODY = [
  '.....KKKKKK.....',
  '...KKWWWWWWKK...',
  '..KWWWWWWWWWWK..',
  '..KWWWWWWWWWWK..',
  '..KWWWWWWWWWWK..',
  '..KWWWWWWWWWWK..',
  '..KWEEWWWWEEWK..',
  '..KWEEWWWWEEWK..',
  '..KWWWWWWWWWWK..',
  '..KWWWWWWWWWWK..',
  '..KWWWWWWWWWWK..',
  '..KWWWWKKWWWWK..',
  '..KWWWWWWWWWWK..',
  '..KWWWWWWWWWWK..',
  '...KWKWWKWWKWK..',
  '................',
];
const SPRITES = {
  egg: {
    eyes: [],
    rows: [
      '......KKKK......',
      '....KKWWWWKK....',
      '...KWWWWWWWWK...',
      '..KWWWWWWWWWWK..',
      '..KWWUUWWWWWWK..',
      '..KWUUWWWWOWWK..',
      '..KWWWWWWWWWWK..',
      '..KWWWWOWWWWWK..',
      '..KWWWWWWUUWWK..',
      '..KWWWWWWWWWWK..',
      '..KWWPWWWWWWWK..',
      '..KWWWWWWWWWWK..',
      '..KWWWWWWWWWWK..',
      '...KWWWWWWWWK...',
      '....KKWWWWKK....',
      '......KKKK......',
    ],
  },
  baby: {
    eyes: [[4, 6], [10, 6]],
    rows: GHOST_BODY.slice(),
    override: { 9: '..KPWWWWWWWWPK..', 12: '..KWWBBBBWWWWK..' },
  },
  lil: {
    eyes: [[4, 6], [10, 6]],
    rows: GHOST_BODY.slice(),
    override: { 0: '..PPK....KPP....', 1: '..PPKWWWWWWKPP..' },
  },
  elder: {
    eyes: [[4, 6], [10, 6]],
    rows: GHOST_BODY.map((r) => r.replace(/W/g, 'g')),
    override: {
      0: '..G..GG..GG..G..',
      1: '..GGGGGGGGGGGG..',
      10: '..KgggKKKKgggK..',
    },
  },
  spirit: {
    eyes: [],
    rows: [
      '.....KKKKKK.....',
      '...KKwwwwwwKK...',
      '..KwwwwwwwwwwK..',
      '..KwwwwwwwwwwK..',
      '..KwwwwwwwwwwK..',
      '..KwwwwwwwwwwK..',
      '..KWXKWWWWKXWK..',
      '..KWKXWWWWXKWK..',
      '..KwwwwwwwwwwK..',
      '..KwwwwwwwwwwK..',
      '..KwwwwwwwwwwK..',
      '..KWWWKWWKWWWK..',
      '..KwwwwwwwwwwK..',
      '..KwwwwwwwwwwK..',
      '....K..K..K.....',
      '................',
    ],
  },
  chubby: {
    eyes: [[3, 6], [11, 6]],
    rows: [
      '................',
      '....KKKKKKKK....',
      '..KKWWWWWWWWKK..',
      '.KWWWWWWWWWWWWK.',
      '.KWWWWWWWWWWWWK.',
      '.KWWWWWWWWWWWWK.',
      '.KWEEWWWWWWEEWK.',
      '.KWEEWWWWWWEEWK.',
      '.KWWWWWWWWWWWWK.',
      '.KWWWWWWWWWWWWK.',
      '.KWWWWKKKKWWWWK.',
      '.KWWWWWWWWWWWWK.',
      '.KWWWWWWWWWWWWK.',
      '..KWWWWWWWWWWK..',
      '...KWKWWKWWKWK..',
      '................',
    ],
  },
};

function todayStr(d) {
  const t = d || new Date();
  const m = String(t.getMonth() + 1).padStart(2, '0');
  const day = String(t.getDate()).padStart(2, '0');
  return t.getFullYear() + '-' + m + '-' + day;
}
function yesterdayStr() {
  return todayStr(new Date(Date.now() - 86400000));
}

function defaultState() {
  return {
    name: 'Boo',
    stage: 'egg',
    ageTicks: 0,
    hunger: 80, happiness: 70, energy: 80, spook: 20, clean: 80,
    treats: 5,
    totalFeeds: 0, totalPlays: 0, totalCleans: 0,
    sleeping: false, alive: true, neglectTicks: 0,
    muted: true, nightMode: 'auto', // auto | day | night
    createdAt: Date.now(), lastSeen: Date.now(),
    log: [],
    // v2: fitness — steps are the only way to evolve.
    stepsTotal: 0, stepsToday: 0, stepsDate: todayStr(),
    streak: 0, lastGoalDate: null,
    pedoStatus: 'off', // off | on | denied | unsupported
    demoSteps: 0, evoBaseline: 0,
    weight: 5, weightBurnAcc: 0,
    claimedMilestones: [], accessories: [],
    // v3: Walk Points + Power Up shop. pointsGranted is the watermark:
    // points already paid out for steps, so a reload never double-pays.
    // stepBlocks is the same idea for 100-step blocks: treats (base 1
    // per block, +1 per Long Stride level) and Swift Feet bonus points
    // (+1 per block per level) are paid once per block, never twice.
    points: 0, pointsGranted: 0, goalBonusDate: null,
    upgrades: {}, stepBlocks: 0,
  };
}

let state = load();

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const s = Object.assign(defaultState(), parsed);
    s.log = Array.isArray(parsed.log) ? parsed.log : [];
    s.claimedMilestones = Array.isArray(parsed.claimedMilestones) ? parsed.claimedMilestones : [];
    s.accessories = Array.isArray(parsed.accessories) ? parsed.accessories : [];
    // v1 saves migrate gracefully: old pets keep their stage, and their
    // step counters start at 0 (effective steps = total - baseline).
    if (typeof s.stepsTotal !== 'number') s.stepsTotal = 0;
    if (typeof s.weight !== 'number') s.weight = 5;
    // v3 migration: a v2 save has steps but no points. Its starting
    // balance is floor(effective steps / 10) — the points those steps
    // already earned — and the watermark is set to the same value, so
    // the next walk never re-pays them. NOTE: the check reads `parsed`
    // (the raw save), not the merged state — defaultState() already
    // supplies points: 0, which would mask a missing field.
    // The 100-step block watermark is set to the blocks already walked,
    // so old saves do NOT get retroactive treats or Swift Feet bonus
    // points for steps walked before v3: treats are earned by walking
    // from here on.
    if (typeof parsed.points !== 'number' || typeof parsed.pointsGranted !== 'number') {
      const eff = Math.max(0, (s.stepsTotal || 0) - (s.evoBaseline || 0));
      s.points = Math.floor(eff / POINTS_PER_STEPS);
      s.pointsGranted = s.points;
    }
    if (typeof parsed.stepBlocks !== 'number') {
      const eff = Math.max(0, (s.stepsTotal || 0) - (s.evoBaseline || 0));
      s.stepBlocks = Math.floor(eff / STEPS_PER_KG);
    }
    if (typeof s.upgrades !== 'object' || s.upgrades === null) s.upgrades = {};
    // Drop upgrades that no longer exist (e.g. Lucky Charm, removed
    // with the mini-game in v3) so a stale save cannot buy a dead item.
    Object.keys(s.upgrades).forEach((k) => {
      if (!SHOP.some((item) => item.id === k)) delete s.upgrades[k];
    });
    return s;
  } catch (e) {
    return defaultState();
  }
}

function save() {
  state.lastSeen = Date.now();
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* storage full/blocked */ }
}

/* Bounds only — no rounding. Stats stay fractional between ticks so
   small effects (e.g. Happy Soul's 15% slower decay) are real instead
   of rounding away to the same whole number; display code rounds. */
function clamp(v) { return Math.max(0, Math.min(100, v)); }
function $(id) { return document.getElementById(id); }

/* Effective steps count toward evolution (total minus the baseline set
   on revive, so a revived ghost must walk again to re-evolve). */
function effSteps() { return Math.max(0, state.stepsTotal - (state.evoBaseline || 0)); }
function nextEvo() {
  if (state.stage === 'egg') return { stage: 'baby', at: EVO_THRESHOLDS.baby };
  if (state.stage === 'baby') return { stage: 'lil', at: EVO_THRESHOLDS.lil };
  if (state.stage === 'lil') return { stage: 'elder', at: EVO_THRESHOLDS.elder };
  return null;
}
function computeCool() {
  const base = COOL_BASE[state.stage] || 0;
  return clamp(base + Math.min(45, Math.floor(effSteps() / 50)) + 10 * upgLevel('aura'));
}
function computeFans() {
  const bonus = state.stage === 'elder' ? 10 : state.stage === 'lil' ? 5 : state.stage === 'baby' ? 1 : 0;
  return Math.floor(state.stepsTotal / 200) + bonus;
}
function fanTitle(fans) {
  for (const t of FAN_TITLES) if (fans >= t.min) return t.title;
  return 'No fans yet';
}

/* ---------- v3: Walk Points + Power Up shop ---------- */
function upgLevel(id) { return (state.upgrades && state.upgrades[id]) || 0; }
function maxHunger() { return 100 + 10 * upgLevel('heart'); }
function happyFactor() { return 1 - 0.15 * upgLevel('soul'); }
function reviveCost() { return upgLevel('chance') > 0 ? 1 : REVIVE_BASE_COST; }

/* Cost of the next level: base × 1.5 per level already bought. */
function shopCost(item) {
  return Math.round(item.base * Math.pow(1.5, upgLevel(item.id)));
}

/* Pay out points for steps walked so far. The watermark
   (pointsGranted) means a reload — or a second call for the same
   steps — never pays twice. */
function grantStepPoints() {
  const due = Math.floor(effSteps() / POINTS_PER_STEPS) - (state.pointsGranted || 0);
  if (due > 0) {
    state.pointsGranted += due;
    state.points += due;
  }
  return due > 0 ? due : 0;
}

function buyUpgrade(id) {
  const item = SHOP.find((s) => s.id === id);
  if (!item) return false;
  const lvl = upgLevel(id);
  if (lvl >= item.max) return false;
  const cost = shopCost(item);
  if (state.points < cost) return false;
  state.points -= cost;
  state.upgrades[id] = lvl + 1;
  soundFor('buy');
  addLog('Power Up: bought ' + item.name + ' Lv ' + (lvl + 1) + ' for ' + cost + ' Walk Points.');
  speak('Power up! ' + item.name + ' is now level ' + (lvl + 1) + '!');
  save(); renderAll();
  return true;
}
function isChubby() { return state.alive && state.stage !== 'egg' && state.weight >= WEIGHT_FAT; }
function isCoolLook() { return state.alive && state.stage === 'elder' && computeCool() >= 70; }
function auraCount() {
  const c = computeCool();
  return c >= 80 ? 5 : c >= 60 ? 3 : c >= 40 ? 2 : c >= 20 ? 1 : 0;
}

/* ---------- audio (WebAudio, off by default) ---------- */
let audioCtx = null;
function beep(freq, durMs, type) {
  if (state.muted) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.08, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + durMs / 1000);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + durMs / 1000);
  } catch (e) { /* audio unavailable */ }
}
function soundFor(action) {
  if (action === 'feed') { beep(520, 120, 'sine'); setTimeout(() => beep(780, 140, 'sine'), 90); }
  else if (action === 'play') { beep(660, 100, 'triangle'); setTimeout(() => beep(880, 100, 'triangle'), 80); }
  else if (action === 'evolve') { [440, 554, 659, 880].forEach((f, i) => setTimeout(() => beep(f, 160, 'sine'), i * 110)); }
  else if (action === 'die') { beep(220, 400, 'sawtooth'); }
  else if (action === 'buy') { beep(660, 100, 'triangle'); setTimeout(() => beep(990, 140, 'triangle'), 90); }
  else if (action === 'step') { beep(880, 40, 'sine'); }
  else { beep(440, 90, 'sine'); }
}

/* ---------- log / speech ---------- */
function addLog(text) {
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  state.log.unshift({ time, text });
  state.log = state.log.slice(0, 30);
  renderLog();
}
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function mood() {
  if (!state.alive) return 'dead';
  if (isChubby()) return 'chubby';
  if (state.sleeping) return 'sleepy';
  if (state.hunger <= 25) return 'hungry';
  if (state.clean <= 25) return 'dirty';
  if (state.energy <= 25) return 'sleepy';
  if (state.spook >= 70) return 'spooky';
  if (state.happiness >= 70) return 'happy';
  return 'happy';
}
function speak(forced) {
  const m = mood();
  let line = forced;
  if (!line) {
    if (state.stage === 'egg') line = pick(SPEECH.egg);
    else if (state.stage === 'elder' && Math.random() < 0.4) line = pick(SPEECH.elder);
    else if (state.stage === 'baby' && Math.random() < 0.4) line = pick(SPEECH.baby);
    else line = pick(SPEECH[m] || SPEECH.happy);
  }
  const el = $('speech');
  if (el) el.textContent = line;
  return line;
}

/* ---------- pixel-art rendering (canvas, no external images) ---------- */
let animFrame = 0; // 0 = eyes open, 1 = blink + bob

/* Build the 16x16 grid for a sprite key, applying stage overrides and
   unlocked accessories. Returns an array of 16 strings of 16 chars. */
function spriteGrid(key) {
  const def = SPRITES[key];
  let rows = def.rows.slice();
  if (def.override) {
    Object.keys(def.override).forEach((r) => { rows[Number(r)] = def.override[r]; });
  }
  // Accessories (never on the egg or the wandering spirit).
  if (key !== 'egg' && key !== 'spirit') {
    const acc = state.accessories || [];
    const set = (r, c, ch) => { rows[r] = rows[r].substring(0, c) + ch + rows[r].substring(c + 1); };
    if (acc.includes('sneakers')) { set(14, 4, 'G'); set(14, 5, 'G'); set(14, 10, 'G'); set(14, 11, 'G'); }
    if (acc.includes('hairpin')) { set(1, 8, 'G'); set(2, 7, 'G'); set(2, 8, 'G'); set(2, 9, 'G'); set(3, 8, 'G'); }
    if (acc.includes('shades') || (key === 'elder' && computeCool() >= 70)) {
      // Two sunglass lenses (not one solid band): left 3-6, right 9-12.
      for (let c = 3; c <= 6; c++) { set(6, c, 'K'); set(7, c, 'K'); }
      for (let c = 9; c <= 12; c++) { set(6, c, 'K'); set(7, c, 'K'); }
      set(6, 4, 'e'); set(6, 10, 'e');
    }
    if (key === 'elder' && computeCool() >= 70) {
      // Cool cloak: purple cape pixels down both sides.
      for (let r = 8; r <= 13; r++) { set(r, 1, 'U'); set(r, 14, 'U'); }
    }
  }
  return rows;
}

function drawSprite(canvas, key, frame) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const def = SPRITES[key];
  const rows = spriteGrid(key);
  const cell = canvas.width / 16;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  const yOff = frame === 1 ? 1 : 0; // bob down one pixel on the blink frame
  for (let r = 0; r < 16; r++) {
    for (let c = 0; c < 16; c++) {
      let ch = rows[r][c];
      if (ch === '.') continue;
      // Blink frame: eyes close — eye cells become body colour, then a
      // 1px dark line is drawn across the eye row below.
      if (frame === 1 && ch === 'E') ch = key === 'elder' ? 'g' : key === 'spirit' ? 'w' : 'W';
      const color = PALETTE[ch] || '#ff00ff';
      ctx.fillStyle = color;
      ctx.fillRect(c * cell, (r + yOff) * cell, cell, cell);
    }
  }
  if (frame === 1) {
    // Closed-eye lines across each 2-wide eye block.
    ctx.fillStyle = PALETTE.K;
    (def.eyes || []).forEach(([x, y]) => {
      ctx.fillRect(x * cell, (y + 1 + yOff) * cell, 2 * cell, cell);
    });
  } else {
    // Eye glints on the open frame.
    ctx.fillStyle = PALETTE.e;
    (def.eyes || []).forEach(([x, y]) => { ctx.fillRect((x + 1) * cell, y * cell, cell, cell); });
  }
}

function currentSpriteKey() {
  if (!state.alive) return 'spirit';
  if (isChubby()) return 'chubby';
  return state.stage;
}

function renderPet() {
  const canvas = $('petCanvas');
  drawSprite(canvas, currentSpriteKey(), animFrame);
  const pet = $('pet');
  if (pet) {
    pet.classList.toggle('sleeping', !!state.sleeping && state.alive);
    pet.classList.toggle('dead', !state.alive);
    pet.classList.toggle('chubby', isChubby());
    pet.classList.toggle('wilt', state.alive && state.hunger <= 15);
    pet.classList.toggle('cool', isCoolLook());
  }
  const zzz = $('zzz');
  if (zzz) zzz.hidden = !(state.sleeping && state.alive);
  $('stageBadge').textContent = state.alive
    ? STAGE_LABELS[state.stage] + (isChubby() ? ' (Chubby)' : '')
    : STAGE_LABELS.spirit;
  $('stageBadge').classList.toggle('dead', !state.alive);
  $('petName').value = state.name;
  $('feedName').textContent = state.name;
  // Aura sparkles grow with Cool; fan ghosts appear once fans >= 5.
  const sp = $('sparkles');
  if (sp) {
    const n = auraCount();
    const kids = sp.querySelectorAll('.spark');
    if (kids.length !== n) {
      sp.innerHTML = '';
      for (let i = 0; i < n; i++) {
        const s = document.createElement('span');
        s.className = 'spark';
        s.style.left = (8 + i * 18 + (i % 2) * 6) + '%';
        s.style.top = (10 + (i % 3) * 18) + '%';
        s.style.animationDelay = (i * 0.35) + 's';
        sp.appendChild(s);
      }
    }
  }
  const fg = $('fanGhosts');
  if (fg) {
    const fans = computeFans();
    const n = fans >= 5 ? Math.min(3, Math.floor(fans / 5)) : 0;
    const kids = fg.querySelectorAll('canvas');
    if (kids.length !== n) {
      fg.innerHTML = '';
      for (let i = 0; i < n; i++) {
        const wrap = document.createElement('span');
        wrap.className = 'fan';
        const heart = document.createElement('span');
        heart.className = 'fan-heart';
        heart.textContent = '♥';
        const c = document.createElement('canvas');
        c.width = 16; c.height = 16; c.className = 'fan-canvas';
        wrap.appendChild(heart); wrap.appendChild(c);
        fg.appendChild(wrap);
        drawSprite(c, 'baby', 0);
      }
    }
  }
}

/* ---------- pedometer (DeviceMotion) + steps ---------- */
const pedo = { lastStepAt: 0, armed: true, lastMag: 0 };

function rolloverSteps() {
  const today = todayStr();
  if (state.stepsDate === today) return;
  const yday = yesterdayStr();
  // The streak was already counted the moment the goal was crossed
  // (see addSteps). Rollover only breaks it: if yesterday just ended
  // without reaching the goal — or there was a gap of missed days —
  // the streak resets to 0.
  if (state.stepsDate === yday) {
    if (state.stepsToday < DAILY_GOAL) state.streak = 0;
  } else {
    state.streak = 0;
  }
  state.stepsToday = 0;
  state.stepsDate = today;
}

function checkMilestones() {
  for (const m of MILESTONES) {
    if (state.stepsTotal >= m.steps && !(state.claimedMilestones || []).includes(m.steps)) {
      state.claimedMilestones.push(m.steps);
      if (!state.accessories.includes(m.acc)) state.accessories.push(m.acc);
      state.treats += m.treats;
      addLog('Walking milestone: ' + m.steps + ' steps! Earned +' + m.treats + ' treats and unlocked ' + m.label + '.');
      speak('I walked ' + m.steps + ' steps! I earned ' + m.label + ' and ' + m.treats + ' treats!');
      soundFor('evolve');
    }
  }
}

function addSteps(n, opts) {
  if (!n || n <= 0) return;
  const demo = !!(opts && opts.demo);
  rolloverSteps();
  const before = state.stepsTotal;
  state.stepsTotal += n;
  state.stepsToday += n;
  if (demo) state.demoSteps += n;
  // Weight: every 100 walked steps burn 1 weight unit.
  state.weightBurnAcc += n;
  while (state.weightBurnAcc >= STEPS_PER_KG) {
    state.weightBurnAcc -= STEPS_PER_KG;
    state.weight = Math.max(WEIGHT_MIN, +(state.weight - 1).toFixed(1));
  }
  // v3: walking earns Walk Points (1 per 10 effective steps, watermarked
  // so reloads never double-pay), treats (1 per 100 steps + 1 per Long
  // Stride level), and Swift Feet bonus points (+1 per 100 steps per
  // level). The 100-step rewards share one watermark (stepBlocks), so
  // a reload — or a second call for the same steps — never pays twice.
  grantStepPoints();
  const blocks = Math.floor(effSteps() / STEPS_PER_KG);
  const newBlocks = blocks - (state.stepBlocks || 0);
  if (newBlocks > 0) {
    state.stepBlocks = blocks;
    state.treats += newBlocks * (TREATS_PER_BLOCK + upgLevel('stride'));
    state.points += newBlocks * upgLevel('feet');
  }
  // Daily goal crossing updates the streak — and pays the +20 WP bonus
  // once per day (tracked by goalBonusDate, never twice).
  if (state.stepsToday >= DAILY_GOAL && state.lastGoalDate !== state.stepsDate) {
    state.streak = (state.lastGoalDate === yesterdayStr()) ? state.streak + 1 : 1;
    state.lastGoalDate = state.stepsDate;
    addLog('Daily goal reached: ' + DAILY_GOAL + ' steps! Streak: ' + state.streak + ' day(s).');
    speak('I hit ' + DAILY_GOAL + ' steps today! My streak is ' + state.streak + '!');
    if (state.goalBonusDate !== state.stepsDate) {
      state.goalBonusDate = state.stepsDate;
      state.points += GOAL_BONUS_WP;
      addLog('Daily goal bonus: +' + GOAL_BONUS_WP + ' Walk Points!');
    }
  }
  checkMilestones();
  checkEvolution();
  if (Math.random() < 0.15) speak(pick(SPEECH.walking));
  save(); renderAll();
  return state.stepsTotal - before;
}

function addDemoSteps(n) {
  const added = addSteps(n || 50, { demo: true });
  addLog('Added ' + added + ' demo steps (testing only — real evolution uses your phone motion sensor).');
  return added;
}

/* Accelerometer peak detection: a step is a magnitude peak above
   ~11.4 m/s^2 (gravity 9.81 + motion) after re-arming below 10.6,
   with at least 280 ms between steps. */
function onMotion(e) {
  const a = e.accelerationIncludingGravity || e.acceleration;
  if (!a || typeof a.x !== 'number') return;
  const mag = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
  const now = Date.now();
  if (pedo.armed && mag > 11.4 && now - pedo.lastStepAt > 280) {
    pedo.lastStepAt = now;
    pedo.armed = false;
    addSteps(1, { demo: false });
  } else if (!pedo.armed && mag < 10.6) {
    pedo.armed = true;
  }
  pedo.lastMag = mag;
}

function setPedoStatus(s, msg) {
  state.pedoStatus = s;
  const el = $('pedoStatus');
  if (el) el.textContent = msg || ('Pedometer: ' + s);
  const btn = $('pedoBtn');
  if (btn) btn.textContent = s === 'on' ? 'Pedometer: On' : 'Enable pedometer';
  save();
}

function enablePedometer() {
  if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
    // iOS: motion permission needs a user gesture — this click is it.
    DeviceMotionEvent.requestPermission().then((res) => {
      if (res === 'granted') {
        window.addEventListener('devicemotion', onMotion);
        setPedoStatus('on', 'Pedometer: On — walk to evolve your ghost!');
      } else {
        setPedoStatus('denied', 'Pedometer: Denied — allow Motion in your browser settings, or use Demo steps.');
      }
    }).catch(() => setPedoStatus('denied', 'Pedometer: Denied — allow Motion in your browser settings, or use Demo steps.'));
    return;
  }
  if (typeof window !== 'undefined' && 'ondevicemotion' in window) {
    window.addEventListener('devicemotion', onMotion);
    setPedoStatus('on', 'Pedometer: On — walk to evolve your ghost!');
    return;
  }
  setPedoStatus('unsupported', 'Pedometer: Not supported on this device — walk with your phone, or use Demo steps to preview evolution.');
}

/* ---------- render: stats, fitness, evolution, popularity ---------- */
function renderStats() {
  const set = (id, v) => {
    const val = $(id + 'Val'); const bar = $(id + 'Bar');
    if (val) val.textContent = Math.round(v);
    if (bar) bar.style.width = clamp(v) + '%';
  };
  // Hunger bar is relative to max Hunger (Strong Heart raises the cap).
  const hVal = $('hungerVal'); if (hVal) hVal.textContent = Math.round(state.hunger) + (maxHunger() > 100 ? ' / ' + maxHunger() : '');
  const hBar = $('hungerBar'); if (hBar) hBar.style.width = Math.min(100, (state.hunger / maxHunger()) * 100) + '%';
  set('happy', state.happiness); set('energy', state.energy);
  set('spook', state.spook); set('clean', state.clean);
  const wVal = $('weightVal'); if (wVal) wVal.textContent = state.weight.toFixed(1);
  const wBar = $('weightBar'); if (wBar) wBar.style.width = clamp((state.weight / WEIGHT_MAX) * 100) + '%';
  const cool = computeCool();
  const cVal = $('coolVal'); if (cVal) cVal.textContent = cool;
  const cBar = $('coolBar'); if (cBar) cBar.style.width = cool + '%';
  $('ageText').textContent = state.ageTicks + 'h';
  $('treatsText').textContent = state.treats;
  // Growth path: how this ghost is growing up, from the upgrades bought.
  const pathEl = $('pathText');
  if (pathEl) pathEl.textContent = growthPath();
  const m = mood();
  let status;
  if (!state.alive) status = 'Status: A wandering spirit. It can be revived.';
  else if (state.hunger <= 15) status = 'Warning: weak and limp — feed it now or it will fade away!';
  else if (state.weight >= 12) status = 'Warning: too heavy to float properly! Walk to slim down.';
  else if (state.sleeping) status = 'Status: Sleeping. Energy is recovering.';
  else if (state.hunger <= 25) status = 'Status: Very hungry — feed it soon!';
  else if (state.energy <= 25) status = 'Status: Exhausted — time for sleep.';
  else if (state.clean <= 25) status = 'Status: Filthy — it needs a clean.';
  else if (m === 'spooky') status = 'Status: Feeling very spooky tonight.';
  else if (isChubby()) status = 'Status: Chubby and slow — walking burns weight!';
  else status = 'Status: Curious and a little peckish.';
  $('statusLine').textContent = status;
  // evolution — steps ONLY. Time alone never evolves.
  const order = STAGES.indexOf(state.stage);
  document.querySelectorAll('#evoTrack li').forEach((li) => {
    const idx = STAGES.indexOf(li.dataset.stage);
    li.classList.toggle('active', idx === order && state.alive);
    li.classList.toggle('done', idx < order);
  });
  const nxt = nextEvo();
  let hint;
  if (!state.alive) hint = 'Revive your spirit to continue evolving.';
  else if (!nxt) hint = 'Elder Phantom — the final form. Keep walking to stay cool and popular!';
  else {
    const need = nxt.at - effSteps();
    hint = need > 0
      ? 'Next: ' + STAGE_LABELS[nxt.stage] + ' — walk ' + need + ' more steps (' + effSteps() + ' / ' + nxt.at + '). Time alone will not evolve it.'
      : 'Next: ' + STAGE_LABELS[nxt.stage] + ' — step goal reached!';
  }
  $('evoHint').textContent = hint;
  const prog = nxt ? Math.min(100, (effSteps() / nxt.at) * 100) : 100;
  $('evoBar').style.width = prog + '%';
  const evoSteps = $('evoStepsText');
  if (evoSteps) evoSteps.textContent = nxt ? effSteps() + ' / ' + nxt.at + ' steps to evolve' : 'Fully evolved!';
  // fitness dashboard
  const ft = $('fitStepsToday'); if (ft) ft.textContent = state.stepsToday;
  const ftt = $('fitStepsTotal'); if (ftt) ftt.textContent = state.stepsTotal;
  const fd = $('fitDistance');
  if (fd) {
    const metres = state.stepsToday * STEP_METRES;
    fd.textContent = metres >= 1000 ? (metres / 1000).toFixed(2) + ' km' : Math.round(metres) + ' m';
  }
  const fc = $('fitCalories'); if (fc) fc.textContent = (state.stepsToday * STEP_KCAL).toFixed(1) + ' kcal';
  const fg = $('fitGoalText');
  if (fg) fg.textContent = state.stepsToday + ' / ' + DAILY_GOAL + ' steps today';
  const fgb = $('fitGoalBar'); if (fgb) fgb.style.width = Math.min(100, (state.stepsToday / DAILY_GOAL) * 100) + '%';
  const fs = $('fitStreak'); if (fs) fs.textContent = state.streak + ' day' + (state.streak === 1 ? '' : 's');
  const dm = $('demoStepsCount'); if (dm) dm.textContent = state.demoSteps + ' demo steps (testing only)';
  // v3: Walk Points balance (fitness dashboard + shop).
  const fp = $('fitPoints'); if (fp) fp.textContent = state.points + ' WP';
  const sp = $('shopPoints'); if (sp) sp.textContent = state.points + ' WP';
  updateShop();
  // popularity
  const fans = computeFans();
  const hearts = Math.min(5, Math.max(1, Math.floor(fans / 5) + (fans > 0 ? 1 : 0)));
  const ph = $('popHearts');
  if (ph) ph.textContent = '♥'.repeat(hearts) + '♡'.repeat(5 - hearts);
  const pf = $('popFans'); if (pf) pf.textContent = fans + ' fan' + (fans === 1 ? '' : 's');
  const pt = $('popTitle'); if (pt) pt.textContent = fanTitle(fans);
  // buttons
  const dead = !state.alive;
  $('feedBtn').disabled = dead; $('playBtn').disabled = dead || state.sleeping;
  $('cleanBtn').disabled = dead;
  // No mini-game fallback is needed: treats come from walking, so even
  // a wandering spirit with 0 treats can walk 100 steps and earn its
  // way home. Revive is never a soft-lock.
  $('sleepBtn').textContent = state.sleeping ? '☾ Wake up' : '☾ Sleep';
  $('sleepBtn').disabled = dead;
  $('revivePanel').hidden = state.alive;
  const rb = $('reviveBtn');
  if (rb) {
    const c = reviveCost();
    rb.textContent = 'Revive spirit — ' + c + ' treat' + (c > 1 ? 's' : '');
  }
  if (!state.alive) $('feedPanel').hidden = true;
}
/* ---------- v3: Power Up shop UI ---------- */
/* The shop DOM is built once (init); updateShop only refreshes the
   level pips, costs, and disabled states, so a 5-second tick never
   steals keyboard focus from a shop button. */
function buildShop() {
  const wrap = $('shopItems');
  if (!wrap) return;
  wrap.innerHTML = '';
  for (const item of SHOP) {
    const card = document.createElement('div');
    card.className = 'shop-item';
    const title = document.createElement('h4');
    title.textContent = item.name;
    const desc = document.createElement('p');
    desc.className = 'shop-desc';
    desc.textContent = item.desc;
    const level = document.createElement('p');
    level.className = 'shop-level';
    level.id = 'shop-level-' + item.id;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'action-btn shop-buy';
    btn.dataset.shop = item.id;
    btn.addEventListener('click', () => { buyUpgrade(item.id); });
    card.appendChild(title);
    card.appendChild(desc);
    card.appendChild(level);
    card.appendChild(btn);
    wrap.appendChild(card);
  }
}
function updateShop() {
  // Growth path line: shows how this ghost is growing up, from the
  // upgrades bought so far — the visible payoff of the player's choices.
  const pl = $('pathLine');
  if (pl) {
    const p = growthPath();
    pl.textContent = 'Your ghost\u2019s path: ' + p + ' — ' + PATH_BLURBS[p];
  }
  for (const item of SHOP) {
    const lvl = upgLevel(item.id);
    const levelEl = $('shop-level-' + item.id);
    if (levelEl) levelEl.textContent = 'Lv ' + lvl + ' / ' + item.max;
    const btn = document.querySelector('[data-shop="' + item.id + '"]');
    if (!btn) continue;
    if (lvl >= item.max) {
      btn.textContent = 'MAX';
      btn.disabled = true;
    } else {
      const cost = shopCost(item);
      btn.textContent = 'Buy — ' + cost + ' WP';
      btn.disabled = state.points < cost;
    }
  }
}

function renderLog() {
  const ul = $('log');
  if (!ul) return;
  ul.innerHTML = '';
  if (!state.log.length) { ul.innerHTML = '<li><time>--:--</time>Your haunt log is empty. Feed your ghost to begin.</li>'; return; }
  state.log.forEach((e) => {
    const li = document.createElement('li');
    const t = document.createElement('time'); t.textContent = e.time;
    li.appendChild(t); li.appendChild(document.createTextNode(e.text));
    ul.appendChild(li);
  });
}
function renderDayNight() {
  const hour = new Date().getHours();
  const isNight = state.nightMode === 'night' || (state.nightMode === 'auto' && (hour < 6 || hour >= 18));
  document.body.classList.toggle('day', !isNight);
  const stage = $('stage');
  if (stage) stage.classList.toggle('night', isNight);
  $('dayNightBtn').textContent = 'Night mode: ' + (state.nightMode === 'auto' ? 'Auto' : state.nightMode === 'night' ? 'Night' : 'Day');
  $('dayNightBtn').setAttribute('aria-pressed', String(isNight));
}
function renderAll() { renderPet(); renderStats(); renderLog(); renderDayNight(); }

/* ---------- evolution & death (steps ONLY gate evolution) ---------- */
function checkEvolution() {
  if (!state.alive) return;
  const eff = effSteps();
  let next = null;
  if (state.stage === 'egg' && eff >= EVO_THRESHOLDS.baby) next = 'baby';
  else if (state.stage === 'baby' && eff >= EVO_THRESHOLDS.lil) next = 'lil';
  else if (state.stage === 'lil' && eff >= EVO_THRESHOLDS.elder) next = 'elder';
  if (next) {
    state.stage = next;
    soundFor('evolve');
    addLog(state.name + ' evolved into ' + STAGE_LABELS[next] + ' after ' + eff + ' steps!');
    speak('Look at me! I walked my way into ' + STAGE_LABELS[next] + '!');
    if (next === 'elder') speak(pick(SPEECH.cool));
  }
}
function die() {
  if (!state.alive) return;
  state.alive = false; state.sleeping = false;
  soundFor('die');
  addLog(state.name + ' was neglected and became a wandering spirit.');
  speak();
}

/* ---------- tick ---------- */
function tick() {
  rolloverSteps();
  if (!state.alive) { save(); return; }
  state.ageTicks += 1;
  if (state.sleeping) {
    state.energy = clamp(state.energy + 4);
    state.hunger = clamp(state.hunger - 0.5);
    state.happiness = clamp(state.happiness - 0.3 * happyFactor());
    state.spook = clamp(state.spook + 0.2);
  } else {
    state.hunger = clamp(state.hunger - 1.2);
    state.happiness = clamp(state.happiness - 0.9 * happyFactor());
    state.energy = clamp(state.energy - 0.7);
    state.clean = clamp(state.clean - 0.4);
    const isNight = document.body.classList.contains('day') === false;
    state.spook = clamp(state.spook + (isNight ? 0.4 : -0.2));
  }
  if (state.hunger <= 0) {
    // A chubby ghost fades twice as fast — overfeeding + no walking
    // leads to the same death as neglect.
    state.neglectTicks += isChubby() ? 2 : 1;
    if (state.neglectTicks === 3) speak('I am fading… please feed me, quickly!');
    if (state.neglectTicks >= 6) die();
  } else state.neglectTicks = 0;
  // Time alone never evolves the pet — checkEvolution only reads steps.
  checkEvolution();
  if (Math.random() < 0.25) speak();
  save(); renderAll();
}

function applyOfflineDecay() {
  const elapsedMin = Math.min(180, Math.max(0, (Date.now() - (state.lastSeen || Date.now())) / 60000));
  if (elapsedMin < 1 || !state.alive) return;
  state.ageTicks += Math.floor(elapsedMin / 5);
  state.hunger = clamp(state.hunger - elapsedMin * 0.4);
  state.happiness = clamp(state.happiness - elapsedMin * 0.3 * happyFactor());
  state.energy = clamp(state.energy - elapsedMin * 0.2);
  state.clean = clamp(state.clean - elapsedMin * 0.2);
  if (state.hunger <= 0) addLog('While you were away, ' + state.name + ' grew very hungry.');
}

/* ---------- actions ---------- */
function wakeIfSleeping() { if (state.sleeping) { state.sleeping = false; addLog(state.name + ' woke up.'); } }

function doFeed(foodKey) {
  if (!state.alive) return;
  const f = FOODS[foodKey];
  if (!f) return;
  if (state.treats < f.cost) {
    speak('Not enough treats! Walk 100 steps to earn one.');
    addLog('Tried to feed ' + f.label + ' — not enough treats.');
    return;
  }
  wakeIfSleeping();
  state.treats -= f.cost;
  state.hunger = Math.min(maxHunger(), state.hunger + f.hunger);
  state.happiness = clamp(state.happiness + f.happy);
  state.spook = clamp(state.spook + f.spook);
  state.totalFeeds += 1;
  // Every meal adds weight: +1 per feed. Only walking burns it off.
  const wasChubby = isChubby();
  state.weight = Math.min(WEIGHT_MAX, +(state.weight + 1).toFixed(1));
  soundFor('feed');
  addLog('Fed ' + state.name + ' ' + f.label + ' (-' + f.cost + ' treat' + (f.cost > 1 ? 's' : '') + ', weight +1).');
  if (!wasChubby && isChubby()) {
    speak('Huff… I ate too much and barely walked… I feel so heavy…');
    addLog(state.name + ' got chubby! Walk 100 steps to burn 1 weight.');
  } else {
    speak(pick(['Nom nom nom… ectoplasm never tasted so good!', 'Yum! More, please!', 'That hit the spooky spot. Thank you!']));
  }
  checkEvolution(); save(); renderAll();
}
function doPlay() {
  if (!state.alive || state.sleeping) return;
  state.happiness = clamp(state.happiness + 12);
  state.energy = clamp(state.energy - 8);
  state.spook = clamp(state.spook + 3);
  state.totalPlays += 1;
  soundFor('play');
  addLog('Played with ' + state.name + '.');
  speak(pick(['Wheee! Again! Again!', 'You are really good at peek-a-boo.', 'I love playtime!']));
  checkEvolution(); save(); renderAll();
}
function doClean() {
  if (!state.alive) return;
  wakeIfSleeping();
  state.clean = 100; state.happiness = clamp(state.happiness + 6);
  state.totalCleans += 1;
  soundFor('clean');
  addLog('Cleaned ' + state.name + ' until it sparkled.');
  speak('Ahh, squeaky clean! No more cobwebs.');
  save(); renderAll();
}
function doSleepToggle() {
  if (!state.alive) return;
  state.sleeping = !state.sleeping;
  addLog(state.sleeping ? state.name + ' went to sleep.' : state.name + ' woke up.');
  speak(state.sleeping ? 'Goodnight… do not let the bed ghosts bite.' : 'I am awake! What did I miss?');
  soundFor('sleep'); save(); renderAll();
}
function doRevive() {
  if (state.alive) return false;
  const cost = reviveCost(); // 3 treats, or 1 with Second Chance
  if (state.treats < cost) {
    speak('I need ' + cost + ' treat' + (cost > 1 ? 's' : '') + ' to come home. Walk a little — every 100 steps earns a treat!');
    return false;
  }
  state.treats -= cost;
  state.alive = true; state.stage = 'baby';
  state.evoBaseline = state.stepsTotal; // must walk again to re-evolve
  // v3: the evolution baseline reset also resets the Walk Points
  // watermark AND the 100-step block watermark — the revived ghost
  // re-earns points and treats for NEW steps walked after revival.
  // The WP balance itself is kept, so nothing is double-paid: points
  // and treats only ever come from steps walked since the last watermark.
  state.pointsGranted = 0;
  state.stepBlocks = 0;
  state.ageTicks = Math.max(state.ageTicks, 6);
  state.hunger = 60; state.happiness = 60; state.energy = 60; state.spook = 30; state.clean = 80;
  state.weight = 6; state.weightBurnAcc = 0;
  state.neglectTicks = 0;
  soundFor('evolve');
  addLog(state.name + ' was revived and returned as a Baby Ghost, slimmed down to weight 6.');
  speak('I am back! Thank you for calling me home.');
  save(); renderAll();
  return true;
}

/* ---------- wiring ---------- */
function init() {
  rolloverSteps();
  applyOfflineDecay();
  buildShop();
  renderAll(); speak();
  // Blink / bob animation: alternate the two sprite frames.
  setInterval(() => {
    animFrame = animFrame === 0 ? 1 : 0;
    renderPet();
  }, 600);
  $('feedBtn').addEventListener('click', () => { $('feedPanel').hidden = !$('feedPanel').hidden; });
  document.querySelectorAll('.food-btn').forEach((b) => b.addEventListener('click', () => doFeed(b.dataset.food)));
  $('playBtn').addEventListener('click', doPlay);
  $('cleanBtn').addEventListener('click', doClean);
  $('sleepBtn').addEventListener('click', doSleepToggle);
  $('reviveBtn').addEventListener('click', doRevive);
  $('petName').addEventListener('change', (e) => {
    const v = e.target.value.trim();
    if (v) { state.name = v.slice(0, 16); addLog('Renamed your ghost to ' + state.name + '.'); save(); renderAll(); }
    else e.target.value = state.name;
  });
  $('soundBtn').addEventListener('click', () => {
    state.muted = !state.muted;
    $('soundBtn').textContent = 'Sound: ' + (state.muted ? 'Off' : 'On');
    $('soundBtn').setAttribute('aria-pressed', String(!state.muted));
    if (!state.muted) soundFor('play');
    save();
  });
  $('dayNightBtn').addEventListener('click', () => {
    state.nightMode = state.nightMode === 'auto' ? 'night' : state.nightMode === 'night' ? 'day' : 'auto';
    renderDayNight(); save();
  });
  $('resetBtn').addEventListener('click', () => {
    if (window.confirm('Start over with a brand-new egg? Your current ghost will be gone.')) {
      try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
      state = defaultState();
      addLog('A new egg appeared in the attic.');
      save(); renderAll(); speak();
    }
  });
  const pedoBtn = $('pedoBtn');
  if (pedoBtn) pedoBtn.addEventListener('click', enablePedometer);
  const demoBtn = $('demoStepsBtn');
  if (demoBtn) demoBtn.addEventListener('click', () => { addDemoSteps(50); speak('Those were demo steps — real evolution uses your phone motion sensor!'); });
  // Pedometer status text on load (no sensor is assumed until enabled).
  if (state.pedoStatus === 'on') setPedoStatus('off', 'Pedometer: Off — tap Enable to count real steps.');
  else if (state.pedoStatus === 'unsupported') setPedoStatus('unsupported', 'Pedometer: Not supported on this device — walk with your phone, or use Demo steps to preview evolution.');
  else if (state.pedoStatus === 'denied') setPedoStatus('denied', 'Pedometer: Denied — allow Motion in your browser settings, or use Demo steps.');
  else setPedoStatus('off', 'Pedometer: Off — tap Enable to count real steps.');
  // initial button labels from state
  $('soundBtn').textContent = 'Sound: ' + (state.muted ? 'Off' : 'On');
  $('soundBtn').setAttribute('aria-pressed', String(!state.muted));
  if (state.log.length === 0) addLog('A new egg appeared in the attic.');
  setInterval(tick, TICK_MS);
  save();
}

document.addEventListener('DOMContentLoaded', init);
// Test hooks for headless checks (state snapshot + step injection).
window.__ghostchi = {
  get state() { return state; },
  feed: doFeed, play: doPlay, clean: doClean, tick,
  addSteps, addDemoSteps, checkEvolution, computeCool, computeFans, fanTitle,
  isChubby, isCoolLook, effSteps, rolloverSteps, drawSprite, currentSpriteKey, spriteGrid,
  revive: doRevive, growthPath,
  buyUpgrade, shopCost, grantStepPoints, maxHunger, upgLevel, reviveCost,
  SHOP, POINTS_PER_STEPS, GOAL_BONUS_WP, TREATS_PER_BLOCK,
  SPRITES, EVO_THRESHOLDS, DAILY_GOAL, STORAGE_KEY,
};
