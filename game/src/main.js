// Tumbleworks — the playable game: loop, tools, toolbar, challenges.
// main.js: wires input, physics, rendering and sound together.

import { PHYSICS, TOOL, TOOLS, VIEW } from './config.js';
import { makeRng } from './random.js';
import { makeWorld, stepWorld } from './physics.js';
import {
  buildAnchor, buildBall, buildBalloon, buildBeam, buildBlock, buildElastic,
  buildRocket, buildWheel, challengeStates, demoRover, demoTower, eraseAt,
} from './world.js';
import { drawHud, render } from './render.js';
import { makeDecor, stageShot } from './shots.js';
import { consumeKey, driveOf, makeInput } from './input.js';
import { ensureAudio, setMuted, sfx } from './audio.js';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SEED = Number(params.get('seed') ?? 7) || 7;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const world = makeWorld();
const decor = makeDecor(SEED);
const input = makeInput(canvas);

const state = {
  tool: TOOL.BEAM,
  angleDeg: -90, // rocket heading; blocks rotate with R too
  windOn: false,
  muted: false,
  paused: false,
  dragFrom: null,
  done: { tower: false, bridge: false, rover: false },
  toast: '',
  toastUntil: 0,
};

const statusEl = document.getElementById('status');
const toastEl = document.getElementById('toast');

function showToast(text, ms = 2600) {
  state.toast = text;
  state.toastUntil = performance.now() + ms;
  if (toastEl) {
    toastEl.textContent = text;
    toastEl.classList.add('show');
    window.clearTimeout(showToast._t);
    showToast._t = window.setTimeout(() => toastEl.classList.remove('show'), ms);
  }
  if (statusEl) statusEl.textContent = text;
}

function toolName() {
  return TOOLS.find((t) => t.id === state.tool)?.name ?? '';
}

// ---- Toolbar (DOM, above the canvas) ----
const toolbar = document.getElementById('toolbar');
const toolButtons = [];
for (const t of TOOLS) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'tool';
  b.dataset.tool = String(t.id);
  b.innerHTML = `<span class="key">${t.key}</span><span class="name">${t.name}</span><span class="hint">${t.hint}</span>`;
  b.addEventListener('click', () => {
    ensureAudio();
    selectTool(t.id);
    sfx.click();
  });
  toolbar.appendChild(b);
  toolButtons.push(b);
}
function selectTool(id) {
  state.tool = id;
  for (const b of toolButtons) b.classList.toggle('active', Number(b.dataset.tool) === id);
  const t = TOOLS.find((x) => x.id === id);
  if (t) showToast(`${t.name} — ${t.hint}`);
}
selectTool(TOOL.BEAM);

function addActionButton(label, title, fn) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'action';
  b.textContent = label;
  b.title = title;
  b.addEventListener('click', () => {
    ensureAudio();
    fn();
  });
  toolbar.appendChild(b);
  return b;
}
addActionButton('Demo rover', 'Build a sample rover', () => {
  demoRover(world, 180);
  sfx.place();
  showToast('Demo rover built — drive it with A / D');
});
addActionButton('Demo tower', 'Build a sample tower', () => {
  demoTower(world, 300, 6);
  sfx.place();
  showToast('Demo tower built — stack higher to beat the sky line');
});
addActionButton('Clear', 'Remove everything (C)', () => {
  clearWorld();
});
const muteBtn = addActionButton('Sound: on', 'Mute / unmute (M)', () => {
  state.muted = !state.muted;
  setMuted(state.muted);
  muteBtn.textContent = state.muted ? 'Sound: off' : 'Sound: on';
});

function clearWorld() {
  world.particles.length = 0;
  world.sticks.length = 0;
  world.events.length = 0;
  state.done = { tower: false, bridge: false, rover: false };
  showToast('Cleared — fresh ground');
}

// ---- Placement ----
function placeAt(p) {
  ensureAudio();
  switch (state.tool) {
    case TOOL.BLOCK:
      buildBlock(world, p.x, p.y, 46, state.angleDeg + 90);
      sfx.place();
      break;
    case TOOL.WHEEL:
      buildWheel(world, p.x, p.y);
      sfx.place();
      break;
    case TOOL.ROCKET:
      buildRocket(world, p.x, p.y, state.angleDeg);
      sfx.place();
      break;
    case TOOL.BALLOON:
      buildBalloon(world, p.x, p.y);
      sfx.pop();
      break;
    case TOOL.BALL:
      buildBall(world, p.x, p.y);
      sfx.thud(0.8);
      break;
    case TOOL.ANCHOR:
      buildAnchor(world, p.x, p.y);
      sfx.click();
      break;
    case TOOL.ERASE:
      if (eraseAt(world, p.x, p.y) > 0) sfx.click();
      break;
    default:
      break;
  }
}

function finishDrag(from, to) {
  ensureAudio();
  const len = Math.hypot(to.x - from.x, to.y - from.y);
  if (state.tool === TOOL.BEAM) {
    if (len > 24) {
      buildBeam(world, from.x, from.y, to.x, to.y);
      sfx.place();
    }
  } else if (state.tool === TOOL.ELASTIC) {
    if (len > 24) {
      buildElastic(world, from.x, from.y, to.x, to.y);
      sfx.place();
    }
  }
}

// ---- Sound events from the physics step ----
function drainEvents() {
  let snaps = 0;
  let splashes = 0;
  for (const ev of world.events) {
    if (ev.type === 'snap') snaps += 1;
    else if (ev.type === 'splash') splashes += 1;
    else if (ev.type === 'land' && ev.power > 0.55) sfx.thud(ev.power);
  }
  world.events.length = 0;
  if (snaps > 0) sfx.snap();
  if (splashes > 0) sfx.splash();
}

// ---- Challenges ----
function checkChallenges() {
  const ch = challengeStates(world);
  for (const id of ['tower', 'bridge', 'rover']) {
    if (ch[id].done && !state.done[id]) {
      state.done[id] = true;
      sfx.fanfare();
      showToast(`${id[0].toUpperCase() + id.slice(1)} challenge complete!`, 3600);
    }
  }
  return ch;
}

// ---- Staged screenshot mode: simulate, render once, signal readiness ----
if (SHOT) {
  const staged = stageShot(SHOT, world, SEED);
  const ch = checkChallenges();
  const counts = { parts: world.particles.length, sticks: world.sticks.length };
  render(ctx, world, 1.2, decor, ch, counts, {
    tool: state.tool, toolName: toolName(), angleDeg: state.angleDeg,
    ghost: SHOT === 'build' ? { from: { x: 300, y: 380 }, to: { x: 430, y: 340 }, valid: true } : null,
  });
  document.title = `Tumbleworks — ${staged.caption}`;
  window.__shotReady = true;
} else {
  // ---- Interactive mode ----
  let last = performance.now();
  let acc = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (state.paused) return;

    // Keys.
    for (let n = 1; n <= 9; n += 1) {
      if (consumeKey(input, String(n))) selectTool(n);
    }
    if (consumeKey(input, 'r')) {
      state.angleDeg = state.angleDeg >= 135 ? -90 : state.angleDeg + 45;
      showToast(`Rotate: ${state.angleDeg + 90}°`);
    }
    if (consumeKey(input, 'q')) {
      world.quake = 1;
      sfx.quake();
      showToast('Earthquake!');
    }
    if (consumeKey(input, 'w')) {
      state.windOn = !state.windOn;
      world.wind = state.windOn ? 1 : 0;
      showToast(state.windOn ? 'Wind blowing →' : 'Wind calm');
    }
    if (consumeKey(input, 'c')) clearWorld();
    if (consumeKey(input, 'm')) {
      state.muted = !state.muted;
      setMuted(state.muted);
      muteBtn.textContent = state.muted ? 'Sound: off' : 'Sound: on';
    }
    if (consumeKey(input, 'p')) {
      state.paused = !state.paused;
      showToast(state.paused ? 'Paused' : 'Resumed');
    }

    // Pointer.
    if (input.mouse.justDown) {
      input.mouse.justDown = false;
      ensureAudio();
      const p = { x: input.mouse.x, y: input.mouse.y };
      if (state.tool === TOOL.BEAM || state.tool === TOOL.ELASTIC) {
        state.dragFrom = p;
      } else {
        placeAt(p);
      }
    }
    if (input.mouse.down && state.tool === TOOL.ERASE) {
      eraseAt(world, input.mouse.x, input.mouse.y);
    }
    if (!input.mouse.down && state.dragFrom) {
      finishDrag(state.dragFrom, { x: input.mouse.x, y: input.mouse.y });
      state.dragFrom = null;
    }

    // Rockets: F held fires every rocket.
    const firing = input.keys.has('f');
    for (const p of world.particles) {
      if (p.kind === 'rocket') p.thrust = firing ? 2600 : 0;
    }
    if (firing && world.time % 0.4 < PHYSICS.dt) sfx.rocket();

    // Fixed-step physics.
    acc += dt;
    let n = 0;
    while (acc >= PHYSICS.dt && n < 5) {
      stepWorld(world, PHYSICS.dt, {
        drive: driveOf(input),
        rockets: firing,
        windHeld: state.windOn,
      });
      acc -= PHYSICS.dt;
      n += 1;
    }
    if (n === 5) acc = 0;

    drainEvents();
    const ch = checkChallenges();
    const counts = { parts: world.particles.length, sticks: world.sticks.length };
    const ghost = state.dragFrom
      ? { from: state.dragFrom, to: { x: input.mouse.x, y: input.mouse.y }, valid: true }
      : (state.tool === TOOL.BLOCK || state.tool === TOOL.WHEEL || state.tool === TOOL.ROCKET
        || state.tool === TOOL.BALLOON || state.tool === TOOL.BALL || state.tool === TOOL.ANCHOR
        || state.tool === TOOL.ERASE
        ? { from: { x: input.mouse.x, y: input.mouse.y }, to: null, valid: true } : null);
    render(ctx, world, world.time, decor, ch, counts, {
      tool: state.tool, toolName: toolName(), angleDeg: state.angleDeg, ghost,
    });
  }
  requestAnimationFrame(frame);
  showToast('Build with the toolbar — drag beams, drop wheels, drive with A / D', 4200);
}
