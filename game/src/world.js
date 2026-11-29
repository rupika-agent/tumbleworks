// Tumbleworks — what the player builds with, and how the challenges are judged.
// world.js: spawners for every tool, structure builders, challenge checks.

import { FLAG, GROUND, SKYLINE_Y } from './config.js';
import {
  addParticle, addStick, makeParticle, makeStick, makeWorld, nearestParticle, removeParticle,
} from './physics.js';

export { makeWorld };

/** A beam between two points: joints every ~46 px, wood sticks between them. */
export function buildBeam(world, x1, y1, x2, y2) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const joints = Math.max(2, Math.min(9, Math.round(len / 46) + 1));
  let prev = null;
  let first = null;
  for (let i = 0; i < joints; i += 1) {
    const t = i / (joints - 1);
    const p = addParticle(world, makeParticle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, {
      radius: 4, mass: 0.6, color: '#c98f4e',
    }));
    if (prev) addStick(world, makeStick(prev, p, 'wood'));
    if (!first) first = p;
    prev = p;
  }
  // Snap the beam's ends to nearby parts so structures join up.
  snapEnds(world, first);
  snapEnds(world, prev);
  return { first, last: prev };
}

function snapEnds(world, p) {
  if (!p) return;
  const near = nearestParticle(world, p.x, p.y, 26);
  if (near && near !== p) addStick(world, makeStick(p, near, 'wood'));
}

/** A rigid-ish square block: 4 corners, 6 sticks (edges + both diagonals). */
export function buildBlock(world, x, y, size = 44, angleDeg = 0) {
  const a = (angleDeg * Math.PI) / 180;
  const h = size / 2;
  const corners = [
    [-h, -h], [h, -h], [h, h], [-h, h],
  ].map(([cx, cy]) => {
    const rx = cx * Math.cos(a) - cy * Math.sin(a);
    const ry = cx * Math.sin(a) + cy * Math.cos(a);
    return addParticle(world, makeParticle(x + rx, y + ry, { radius: 5, mass: 1.4, kind: 'block', color: '#d8a24a' }));
  });
  const pairs = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]];
  for (const [i, j] of pairs) addStick(world, makeStick(corners[i], corners[j], 'wood'));
  return corners;
}

/** A wheel: one heavy rolling particle. Attach it to a nearby part if there is one. */
export function buildWheel(world, x, y) {
  const w = addParticle(world, makeParticle(x, y, {
    radius: 22, mass: 2.2, kind: 'wheel', color: '#2e3440',
  }));
  const near = nearestParticle(world, x, y, 70, ['part', 'block']);
  if (near) {
    // A short axle stick so the wheel hangs under a chassis but can roll.
    addStick(world, makeStick(near, w, 'steel'));
  }
  return w;
}

/** A rocket: body particle + thrust. Attach to a nearby part when placed close. */
export function buildRocket(world, x, y, angleDeg = -90) {
  const dir = (angleDeg * Math.PI) / 180;
  const r = addParticle(world, makeParticle(x, y, {
    radius: 9, mass: 0.8, kind: 'rocket', color: '#e2574c',
    thrustDir: dir,
  }));
  r.thrust = 0;
  const near = nearestParticle(world, x, y, 64);
  if (near && near !== r) addStick(world, makeStick(near, r, 'steel'));
  return r;
}

/** A balloon: lifts itself and anything tethered to it. */
export function buildBalloon(world, x, y) {
  const b = addParticle(world, makeParticle(x, y, {
    radius: 20, mass: 0.4, kind: 'balloon', color: '#e2574c', lift: 1250,
  }));
  // Tether to the nearest part, including fixed anchors, so it stays put.
  let near = null;
  let bestD = 110;
  for (const p of world.particles) {
    if (p.dead || p === b) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) {
      bestD = d;
      near = p;
    }
  }
  if (near) {
    addStick(world, makeStick(near, b, 'elastic'));
  }
  return b;
}

/** A heavy steel ball for wrecking things. */
export function buildBall(world, x, y) {
  return addParticle(world, makeParticle(x, y, {
    radius: 17, mass: 4, kind: 'ball', color: '#8d99a8',
  }));
}

/** A fixed anchor point to build from. */
export function buildAnchor(world, x, y) {
  return addParticle(world, makeParticle(x, y, {
    radius: 7, fixed: true, kind: 'anchor', color: '#f2c14e',
  }));
}

/** An elastic band between two points (snaps to nearby parts at each end). */
export function buildElastic(world, x1, y1, x2, y2) {
  let a = nearestParticle(world, x1, y1, 30);
  let b = nearestParticle(world, x2, y2, 30);
  if (!a) a = addParticle(world, makeParticle(x1, y1, { radius: 4, mass: 0.5, color: '#e2574c' }));
  if (!b) b = addParticle(world, makeParticle(x2, y2, { radius: 4, mass: 0.5, color: '#e2574c' }));
  if (a === b) return null;
  return addStick(world, makeStick(a, b, 'elastic'));
}

/** Erase everything within `radius` of the point. Returns how many parts went. */
export function eraseAt(world, x, y, radius = 34) {
  let n = 0;
  for (const p of [...world.particles]) {
    if (!p.dead && Math.hypot(p.x - x, p.y - y) < radius) {
      removeParticle(world, p);
      n += 1;
    }
  }
  return n;
}

// ---- Demo structures (also used by the staged screenshots) ----

/** A tower: a triangulated truss (two posts, cross-braced), `levels` high, at x. */
export function demoTower(world, x, levels = 7) {
  const baseY = GROUND.bankY;
  const half = 34;
  const step = 52;
  let prevL = null;
  let prevR = null;
  for (let level = 0; level <= levels; level += 1) {
    const y = baseY - level * step;
    const l = addParticle(world, makeParticle(x - half, y, { radius: 4, mass: 0.6, color: '#c98f4e' }));
    const r = addParticle(world, makeParticle(x + half, y, { radius: 4, mass: 0.6, color: '#c98f4e' }));
    addStick(world, makeStick(l, r, 'wood')); // cross beam
    if (prevL) {
      addStick(world, makeStick(prevL, l, 'wood')); // left post
      addStick(world, makeStick(prevR, r, 'wood')); // right post
      addStick(world, makeStick(prevL, r, 'wood')); // diagonal
      addStick(world, makeStick(prevR, l, 'wood')); // diagonal
    }
    prevL = l;
    prevR = r;
  }
  return world;
}

/** A bridge across the river: a stiff flat deck, bolted to both banks, with a
 *  lower chord underneath for strength. Nothing sticks up above the deck, so
 *  a rover can roll straight across it. */
export function demoBridge(world) {
  const y0 = GROUND.bankY - 10; // deck
  const y1 = y0 + 30; // lower chord, just above the water
  const x0 = GROUND.leftEnd - 20;
  const x1 = GROUND.rightStart + 20;
  const steps = 8;
  const deck = [];
  const chord = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = x0 + t * (x1 - x0);
    const fixedEnd = i === 0 || i === steps;
    deck.push(addParticle(world, makeParticle(x, y0, {
      radius: 4, mass: 0.7, color: '#c98f4e', fixed: fixedEnd,
    })));
    chord.push(addParticle(world, makeParticle(x, y1, { radius: 4, mass: 0.7, color: '#c98f4e' })));
  }
  for (let i = 0; i <= steps; i += 1) {
    if (i > 0) {
      // The deck itself is steel: short spans snap too easily in wood when a
      // rover rolls over them. The bracing below stays wood.
      addStick(world, makeStick(deck[i - 1], deck[i], 'steel'));
      addStick(world, makeStick(chord[i - 1], chord[i], 'wood'));
    }
    addStick(world, makeStick(deck[i], chord[i], 'wood'));
    if (i > 0) {
      addStick(world, makeStick(deck[i - 1], chord[i], 'wood'));
      addStick(world, makeStick(chord[i - 1], deck[i], 'wood'));
    }
  }
  return world;
}

/** A little rover: a low, wide plank chassis on two wheels, triangulated so it
 *  stays level over bumps, with a rocket on the back. A tall block chassis on
 *  a narrow wheelbase flips the moment it brakes or fires; this one does not. */
export function demoRover(world, x = 180) {
  const y = GROUND.bankY - 50; // plank height
  const wheelY = GROUND.bankY - 22;
  const p1 = addParticle(world, makeParticle(x - 35, y, { radius: 5, mass: 1.2, color: '#d8a24a' }));
  const p2 = addParticle(world, makeParticle(x + 35, y, { radius: 5, mass: 1.2, color: '#d8a24a' }));
  addStick(world, makeStick(p1, p2, 'steel'));
  const w1 = addParticle(world, makeParticle(x - 35, wheelY, {
    radius: 22, mass: 2.2, kind: 'wheel', color: '#2e3440',
  }));
  const w2 = addParticle(world, makeParticle(x + 35, wheelY, {
    radius: 22, mass: 2.2, kind: 'wheel', color: '#2e3440',
  }));
  addStick(world, makeStick(p1, w1, 'steel'));
  addStick(world, makeStick(p2, w2, 'steel'));
  addStick(world, makeStick(p1, w2, 'steel'));
  addStick(world, makeStick(p2, w1, 'steel'));
  addStick(world, makeStick(w1, w2, 'steel'));
  const r = buildRocket(world, x - 42, y - 8, -90);
  addStick(world, makeStick(p1, r, 'steel'));
  return { chassis: [p1, p2], wheels: [w1, w2], rocket: r };
}

// ---- Challenge checks ----

/** Highest built (non-fixed, non-balloon) particle; Tower is done above the sky line. */
export function towerProgress(world) {
  let top = GROUND.bankY;
  for (const p of world.particles) {
    if (p.dead || p.fixed || p.kind === 'balloon') continue;
    if (p.y < top) top = p.y;
  }
  const done = top <= SKYLINE_Y;
  const progress = Math.max(0, Math.min(1, (GROUND.bankY - top) / (GROUND.bankY - SKYLINE_Y)));
  return { progress, done, top };
}

/**
 * Bridge: is there a chain of sticks connecting a part resting on the left bank
 * to a part resting on the right bank, passing over the river?
 */
export function bridgeProgress(world) {
  const parent = new Map();
  const find = (p) => {
    let r = p;
    while (parent.get(r) !== r) r = parent.get(r);
    return r;
  };
  const union = (a, b) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(ra, rb);
  };
  for (const p of world.particles) {
    if (!p.dead) parent.set(p, p);
  }
  for (const s of world.sticks) {
    if (!s.dead) union(s.a, s.b);
  }
  const leftRoots = new Set();
  const rightRoots = new Set();
  let maxReach = GROUND.leftEnd; // furthest x a left-bank-connected part reaches
  for (const p of world.particles) {
    if (p.dead) continue;
    const r = find(p);
    const onLeft = p.x < GROUND.leftEnd && p.y > GROUND.bankY - 30;
    const onRight = p.x > GROUND.rightStart && p.y > GROUND.bankY - 30;
    if (onLeft) {
      leftRoots.add(r);
      if (p.x > maxReach) maxReach = p.x;
    }
    if (onRight) rightRoots.add(r);
  }
  let done = false;
  for (const r of leftRoots) {
    if (rightRoots.has(r)) {
      done = true;
      break;
    }
  }
  const progress = done ? 1 : Math.max(0, Math.min(1, (maxReach - GROUND.leftEnd) / (GROUND.rightStart - GROUND.leftEnd)));
  return { progress, done };
}

/** Rover: closest wheel / chassis particle to the flag. Only parts joined into
 *  a contraption count: a loose wheel dropped on the right bank is not a rover. */
export function roverProgress(world) {
  const joined = new Set();
  for (const s of world.sticks) {
    if (s.dead) continue;
    joined.add(s.a.id);
    joined.add(s.b.id);
  }
  let best = Infinity;
  for (const p of world.particles) {
    if (p.dead || p.kind === 'balloon') continue;
    if (p.kind !== 'wheel' && p.kind !== 'block' && p.kind !== 'part') continue;
    if (!joined.has(p.id)) continue;
    const d = Math.hypot(p.x - FLAG.x, p.y - FLAG.y);
    if (d < best) best = d;
  }
  const start = Math.hypot(180 - FLAG.x, GROUND.bankY - FLAG.y);
  const done = best < 70;
  const progress = best === Infinity ? 0 : Math.max(0, Math.min(1, 1 - best / start));
  return { progress, done, best };
}

export function challengeStates(world) {
  return {
    tower: towerProgress(world),
    bridge: bridgeProgress(world),
    rover: roverProgress(world),
  };
}
