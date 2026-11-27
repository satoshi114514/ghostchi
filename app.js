/* Ghostchi — the haunted Tamagotchi, resurrected.
   Plain JS, no build step, no backend. State lives in localStorage.
   1 tick = 5 seconds of real time = 1 in-game hour. */
'use strict';

const STORAGE_KEY = 'ghostchi-v1';
const TICK_MS = 5000;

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
};

const FOODS = {
  candy: { cost: 1, hunger: 18, happy: 8, spook: 2, clean: 0, label: 'Ghost Candy' },
  soup:  { cost: 2, hunger: 25, happy: 2, spook: 12, clean: 0, label: 'Soul Soup' },
  pie:   { cost: 2, hunger: 20, happy: 12, spook: 3, clean: 0, label: 'Pumpkin Pie' },
};

const STAGES = ['egg', 'baby', 'lil', 'elder'];
const STAGE_LABELS = { egg: 'Egg', baby: 'Baby Ghost', lil: "Lil' Haunt", elder: 'Elder Phantom', spirit: 'Wandering Spirit' };

function defaultState() {
  return {
    name: 'Boo',
    stage: 'egg',
    ageTicks: 0,
    hunger: 80, happiness: 70, energy: 80, spook: 20, clean: 80,
    treats: 5, souls: 0, bestScore: 0, gamesPlayed: 0,
    totalFeeds: 0, totalPlays: 0, totalCleans: 0,
    sleeping: false, alive: true, neglectTicks: 0,
    muted: true, nightMode: 'auto', // auto | day | night
    createdAt: Date.now(), lastSeen: Date.now(),
    log: [],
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
    return s;
  } catch (e) {
    return defaultState();
  }
}

function save() {
  state.lastSeen = Date.now();
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* storage full/blocked */ }
}

function clamp(v) { return Math.max(0, Math.min(100, Math.round(v))); }
function $(id) { return document.getElementById(id); }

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
  else if (action === 'catch') { beep(980, 70, 'sine'); }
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
  $('speech').textContent = line;
  return line;
}

/* ---------- pet rendering: pixel-style SVG, drawn in code ---------- */
function ghostSVG() {
  const isDead = !state.alive;
  const sleeping = state.sleeping;
  const fill = state.stage === 'elder' ? '#e9e4ff' : state.stage === 'lil' ? '#d9ccff' : state.stage === 'baby' ? '#ffffff' : '#ffffff';
  const eye = isDead ? 'M-14 -6 l8 8 M-6 -6 l-8 8 M6 -6 l8 8 M14 -6 l-8 8' : sleeping ? 'M-18 -4 h10 M8 -4 h10' : '';
  const pupils = (!isDead && !sleeping)
    ? '<circle cx="-13" cy="-4" r="5" fill="#1a1033"/><circle cx="13" cy="-4" r="5" fill="#1a1033"/><circle cx="-11" cy="-6" r="1.8" fill="#fff"/><circle cx="15" cy="-6" r="1.8" fill="#fff"/>'
    : '';
  const mouth = isDead ? '<path d="M-6 14 q6 -6 12 0" stroke="#1a1033" stroke-width="3" fill="none" stroke-linecap="round"/>'
    : sleeping ? '<circle cx="0" cy="13" r="3" fill="#1a1033"/>'
    : state.hunger <= 25 ? '<path d="M-7 16 q7 -7 14 0" stroke="#1a1033" stroke-width="3" fill="none" stroke-linecap="round"/>'
    : '<path d="M-8 12 q8 8 16 0" stroke="#1a1033" stroke-width="3" fill="none" stroke-linecap="round"/>';
  const crown = state.stage === 'elder'
    ? '<path d="M-22 -34 l6 -12 6 8 8 -12 8 12 6 -8 6 12 z" fill="#ffd166" stroke="#b8860b" stroke-width="1.5"/>'
    : '';
  const bow = state.stage === 'lil'
    ? '<path d="M-4 -38 l-14 -8 v16 z M4 -38 l14 -8 v16 z" fill="#ff6ec7"/><circle cx="0" cy="-38" r="4" fill="#ff6ec7"/>'
    : '';
  const blush = state.happiness >= 70 ? '<circle cx="-24" cy="6" r="5" fill="#ffb3d9" opacity=".7"/><circle cx="24" cy="6" r="5" fill="#ffb3d9" opacity=".7"/>' : '';
  if (state.stage === 'egg') {
    return '<svg viewBox="0 0 120 120" role="img" aria-label="A spotted ghost egg">'
      + '<ellipse cx="60" cy="66" rx="34" ry="42" fill="#e8ddff" stroke="#a78bfa" stroke-width="3"/>'
      + '<circle cx="46" cy="52" r="6" fill="#a78bfa"/><circle cx="70" cy="46" r="4" fill="#ff9f1c"/>'
      + '<circle cx="74" cy="70" r="6" fill="#a78bfa"/><circle cx="48" cy="78" r="4" fill="#ff6ec7"/>'
      + '<path d="M44 92 l8 -6 6 6 8 -6" stroke="#1a1033" stroke-width="2.5" fill="none" stroke-linecap="round"/>'
      + '<path d="M52 34 q8 -8 16 0" stroke="#1a1033" stroke-width="2.5" fill="none" stroke-linecap="round"/>'
      + '</svg>';
  }
  // Ghost body: rounded top, wavy hem. Blocky pixel feel via crisp edges on the hem.
  return '<svg viewBox="-60 -60 120 120" role="img" aria-label="A little pixel ghost">'
    + crown + bow
    + '<path d="M-38 38 L-38 -6 Q-38 -42 0 -42 Q38 -42 38 -6 L38 38 L28 28 L19 38 L9 28 L0 38 L-9 28 L-19 38 L-28 28 Z" fill="' + fill + '" stroke="#cbb8ff" stroke-width="2" shape-rendering="crispEdges"/>'
    + (eye ? '<path d="' + eye + '" stroke="#1a1033" stroke-width="3" stroke-linecap="round"/>' : '')
    + pupils + blush + mouth
    + '</svg>';
}

/* ---------- render ---------- */
function renderPet() {
  const pet = $('pet');
  pet.innerHTML = ghostSVG();
  pet.classList.toggle('sleeping', !!state.sleeping && state.alive);
  pet.classList.toggle('dead', !state.alive);
  $('zzz').hidden = !(state.sleeping && state.alive);
  $('stageBadge').textContent = state.alive ? STAGE_LABELS[state.stage] : STAGE_LABELS.spirit;
  $('stageBadge').classList.toggle('dead', !state.alive);
  $('petName').value = state.name;
  $('feedName').textContent = state.name;
}
function renderStats() {
  const set = (id, v) => { $(id + 'Val').textContent = Math.round(v); $(id + 'Bar').style.width = clamp(v) + '%'; };
  set('hunger', state.hunger); set('happy', state.happiness); set('energy', state.energy);
  set('spook', state.spook); set('clean', state.clean);
  $('ageText').textContent = state.ageTicks + 'h';
  $('treatsText').textContent = state.treats;
  $('soulsText').textContent = state.souls;
  $('bestText').textContent = state.bestScore;
  const m = mood();
  const status = !state.alive ? 'Status: A wandering spirit. It can be revived.'
    : state.sleeping ? 'Status: Sleeping. Energy is recovering.'
    : state.hunger <= 25 ? 'Status: Very hungry — feed it soon!'
    : state.energy <= 25 ? 'Status: Exhausted — time for sleep.'
    : state.clean <= 25 ? 'Status: Filthy — it needs a clean.'
    : m === 'spooky' ? 'Status: Feeling very spooky tonight.'
    : 'Status: Curious and a little peckish.';
  $('statusLine').textContent = status;
  // evolution
  const order = STAGES.indexOf(state.stage);
  document.querySelectorAll('#evoTrack li').forEach((li) => {
    const idx = STAGES.indexOf(li.dataset.stage);
    li.classList.toggle('active', idx === order && state.alive);
    li.classList.toggle('done', idx < order);
  });
  const hint = !state.alive ? 'Revive your spirit to continue evolving.'
    : state.stage === 'egg' ? 'Hatch: keep your egg warm — feed it twice or wait a little.'
    : state.stage === 'baby' ? 'Next: Lil\u2019 Haunt at 24h with Happiness 40+ and a few games played.'
    : state.stage === 'lil' ? 'Next: Elder Phantom at 60h with Spook 40+.'
    : 'Elder Phantom — the final form. Keep it happy and it will haunt forever.';
  $('evoHint').textContent = hint;
  const progress = state.stage === 'egg' ? Math.min(100, (state.ageTicks / 6) * 100)
    : state.stage === 'baby' ? Math.min(100, (state.ageTicks / 24) * 100)
    : state.stage === 'lil' ? Math.min(100, (state.ageTicks / 60) * 100) : 100;
  $('evoBar').style.width = progress + '%';
  // buttons
  const dead = !state.alive;
  $('feedBtn').disabled = dead; $('playBtn').disabled = dead || state.sleeping;
  $('cleanBtn').disabled = dead;
  // Candy Catch stays available as a wandering spirit, so a player with
  // fewer than 3 treats can always earn the revive cost.
  $('gameBtn').disabled = false;
  $('sleepBtn').textContent = state.sleeping ? '☾ Wake up' : '☾ Sleep';
  $('sleepBtn').disabled = dead;
  $('revivePanel').hidden = state.alive;
  if (!state.alive) $('feedPanel').hidden = true;
}
function renderLog() {
  const ul = $('log');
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
  $('stage').classList.toggle('night', isNight);
  $('dayNightBtn').textContent = 'Night mode: ' + (state.nightMode === 'auto' ? 'Auto' : state.nightMode === 'night' ? 'Night' : 'Day');
  $('dayNightBtn').setAttribute('aria-pressed', String(isNight));
}
function renderAll() { renderPet(); renderStats(); renderLog(); renderDayNight(); }

/* ---------- evolution & death ---------- */
function checkEvolution() {
  if (!state.alive) return;
  let next = null;
  if (state.stage === 'egg' && (state.ageTicks >= 6 || state.totalFeeds >= 2)) next = 'baby';
  else if (state.stage === 'baby' && state.ageTicks >= 24 && state.happiness >= 40 && state.totalPlays >= 2) next = 'lil';
  else if (state.stage === 'lil' && state.ageTicks >= 60 && state.spook >= 40) next = 'elder';
  if (next) {
    state.stage = next;
    soundFor('evolve');
    addLog(state.name + ' evolved into ' + STAGE_LABELS[next] + '!');
    speak('Look at me! I evolved into ' + STAGE_LABELS[next] + '!');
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
  if (!state.alive) { save(); return; }
  state.ageTicks += 1;
  if (state.sleeping) {
    state.energy = clamp(state.energy + 4);
    state.hunger = clamp(state.hunger - 0.5);
    state.happiness = clamp(state.happiness - 0.3);
    state.spook = clamp(state.spook + 0.2);
  } else {
    state.hunger = clamp(state.hunger - 1.2);
    state.happiness = clamp(state.happiness - 0.9);
    state.energy = clamp(state.energy - 0.7);
    state.clean = clamp(state.clean - 0.4);
    const isNight = document.body.classList.contains('day') === false;
    state.spook = clamp(state.spook + (isNight ? 0.4 : -0.2));
  }
  if (state.hunger <= 0) {
    state.neglectTicks += 1;
    if (state.neglectTicks === 3) speak('I am fading… please feed me, quickly!');
    if (state.neglectTicks >= 6) die();
  } else state.neglectTicks = 0;
  checkEvolution();
  if (Math.random() < 0.25) speak();
  save(); renderAll();
}

function applyOfflineDecay() {
  const elapsedMin = Math.min(180, Math.max(0, (Date.now() - (state.lastSeen || Date.now())) / 60000));
  if (elapsedMin < 1 || !state.alive) return;
  state.ageTicks += Math.floor(elapsedMin / 5);
  state.hunger = clamp(state.hunger - elapsedMin * 0.4);
  state.happiness = clamp(state.happiness - elapsedMin * 0.3);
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
    speak('Not enough treats! Play Candy Catch to earn more.');
    addLog('Tried to feed ' + f.label + ' — not enough treats.');
    return;
  }
  wakeIfSleeping();
  state.treats -= f.cost;
  state.hunger = clamp(state.hunger + f.hunger);
  state.happiness = clamp(state.happiness + f.happy);
  state.spook = clamp(state.spook + f.spook);
  state.totalFeeds += 1;
  soundFor('feed');
  addLog('Fed ' + state.name + ' ' + f.label + ' (-' + f.cost + ' treat' + (f.cost > 1 ? 's' : '') + ').');
  speak(pick(['Nom nom nom… ectoplasm never tasted so good!', 'Yum! More, please!', 'That hit the spooky spot. Thank you!']));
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
  if (state.alive) return;
  if (state.treats < 3) {
    speak('I need 3 treats to come home. Play Candy Catch first — spirits can still play!');
    return;
  }
  state.treats -= 3;
  state.alive = true; state.stage = 'baby'; state.ageTicks = Math.max(state.ageTicks, 6);
  state.hunger = 60; state.happiness = 60; state.energy = 60; state.spook = 30; state.clean = 80;
  state.neglectTicks = 0;
  soundFor('evolve');
  addLog(state.name + ' was revived and returned as a Baby Ghost.');
  speak('I am back! Thank you for calling me home.');
  save(); renderAll();
}

/* ---------- Candy Catch mini-game ---------- */
const game = { running: false, score: 0, timeLeft: 30, spawnTimer: null, fallTimer: null, clockTimer: null };
function startGame() {
  if (game.running) return;
  game.running = true; game.score = 0; game.timeLeft = 30;
  $('gameScore').textContent = '0'; $('gameTime').textContent = '30';
  $('gameResult').textContent = '';
  $('gameArea').innerHTML = '';
  $('gameStartBtn').disabled = true;
  addLog('Started a round of Candy Catch.');
  game.spawnTimer = setInterval(spawnFalling, 650);
  game.fallTimer = setInterval(moveFalling, 40);
  game.clockTimer = setInterval(() => {
    game.timeLeft -= 1; $('gameTime').textContent = String(Math.max(0, game.timeLeft));
    if (game.timeLeft <= 0) endGame();
  }, 1000);
}
function spawnFalling() {
  const area = $('gameArea');
  if (!area || !game.running) return;
  const kinds = ['candy', 'candy', 'soul', 'candy', 'spider'];
  const kind = kinds[Math.floor(Math.random() * kinds.length)];
  const el = document.createElement('button');
  el.type = 'button'; el.className = 'falling ' + kind;
  el.textContent = kind === 'candy' ? 'C' : kind === 'soul' ? 'S' : '✕';
  el.setAttribute('aria-label', kind === 'spider' ? 'Spider — avoid' : kind === 'candy' ? 'Candy — catch it' : 'Soul — catch it');
  el.style.left = (4 + Math.random() * 78) + '%';
  el.style.top = '-48px';
  el.dataset.y = '-48'; el.dataset.speed = String(1.6 + Math.random() * 1.8);
  el.addEventListener('click', () => catchItem(el, kind));
  area.appendChild(el);
}
function moveFalling() {
  document.querySelectorAll('#gameArea .falling').forEach((el) => {
    const y = parseFloat(el.dataset.y || '-48') + parseFloat(el.dataset.speed || '2');
    el.dataset.y = String(y);
    el.style.top = y + 'px';
    if (y > 230) el.remove();
  });
}
function catchItem(el, kind) {
  if (!game.running) return;
  if (kind === 'spider') {
    game.score = Math.max(0, game.score - 1);
    state.happiness = clamp(state.happiness - 3);
    speak('Ouch! A spider! That one was not candy.');
  } else {
    game.score += 1;
    state.treats += 1;
    if (kind === 'soul') state.souls += 1;
    soundFor('catch');
  }
  $('gameScore').textContent = String(game.score);
  el.remove();
  save(); renderStats();
}
function endGame() {
  game.running = false;
  [game.spawnTimer, game.fallTimer, game.clockTimer].forEach((t) => { if (t) clearInterval(t); });
  document.querySelectorAll('#gameArea .falling').forEach((el) => el.remove());
  state.gamesPlayed += 1;
  state.bestScore = Math.max(state.bestScore, game.score);
  state.happiness = clamp(state.happiness + Math.min(10, game.score));
  $('gameResult').textContent = 'Caught ' + game.score + ' — earned ' + game.score + ' treat' + (game.score === 1 ? '' : 's') + '!';
  $('gameStartBtn').disabled = false;
  addLog('Candy Catch finished: ' + game.score + ' caught.');
  speak(game.score >= 8 ? 'Amazing catching! I am rich in treats!' : 'Good catching! Let us play again soon.');
  save(); renderAll();
}

/* ---------- wiring ---------- */
function init() {
  applyOfflineDecay();
  renderAll(); speak();
  $('feedBtn').addEventListener('click', () => { $('feedPanel').hidden = !$('feedPanel').hidden; });
  document.querySelectorAll('.food-btn').forEach((b) => b.addEventListener('click', () => doFeed(b.dataset.food)));
  $('playBtn').addEventListener('click', doPlay);
  $('cleanBtn').addEventListener('click', doClean);
  $('sleepBtn').addEventListener('click', doSleepToggle);
  $('reviveBtn').addEventListener('click', doRevive);
  $('gameBtn').addEventListener('click', () => {
    const g = $('game'); g.hidden = false;
    if (typeof g.scrollIntoView === 'function') g.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  $('gameStartBtn').addEventListener('click', startGame);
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
  // initial button labels from state
  $('soundBtn').textContent = 'Sound: ' + (state.muted ? 'Off' : 'On');
  $('soundBtn').setAttribute('aria-pressed', String(!state.muted));
  if (state.log.length === 0) addLog('A new egg appeared in the attic.');
  setInterval(tick, TICK_MS);
  save();
}

document.addEventListener('DOMContentLoaded', init);
// Expose a small test hook (read-only state snapshot) for headless checks.
window.__ghostchi = {
  get state() { return state; },
  feed: doFeed, play: doPlay, clean: doClean, tick, startGame, endGame, STORAGE_KEY,
};
