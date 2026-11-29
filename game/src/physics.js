// Tumbleworks — verlet physics: points, sticks, and the forces that move them.
// physics.js: no libraries, plain arrays and numbers.

import { GROUND, MATERIAL, PHYSICS } from './config.js';

let nextId = 1;

/** A point mass. `fixed` pins it in place; `radius` is for collisions and drawing. */
export function makeParticle(x, y, opts = {}) {
  return {
    id: nextId++,
    x, y, px: x, py: y,
    invMass: opts.fixed ? 0 : 1 / (opts.mass ?? 1),
    radius: opts.radius ?? 5,
    fixed: !!opts.fixed,
    kind: opts.kind ?? 'part', // part | wheel | ball | balloon | rocket | anchor | block
    angle: opts.angle ?? 0, // visual spin (wheels) or heading (rockets)
    spin: 0,
    color: opts.color ?? '#c98f4e',
    dead: false,
    lift: opts.lift ?? 0, // balloon buoyancy, px/s^2 upward
    thrust: 0, // rocket thrust this step, px/s^2
    thrustDir: opts.thrustDir ?? -Math.PI / 2,
    inWater: false,
  };
}

/** A distance constraint between two particles. `type` picks a MATERIAL row. */
export function makeStick(a, b, type = 'wood') {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const mat = MATERIAL[type] ?? MATERIAL.wood;
  return {
    id: nextId++,
    a, b,
    rest: Math.hypot(dx, dy) || 1,
    type,
    stiffness: mat.stiffness,
    breakStrain: mat.breakStrain,
    dead: false,
  };
}

export function makeWorld() {
  return {
    particles: [],
    sticks: [],
    wind: 0, // -1 .. 1, set by the W key / wind slider
    quake: 0, // remaining quake energy, decays
    time: 0,
    events: [], // { type: 'snap' | 'splash' | 'pop' | 'land', x, y, power }
    stats: { snaps: 0, splashes: 0, snapsByType: {} },
  };
}

export function addParticle(world, p) {
  world.particles.push(p);
  return p;
}

export function addStick(world, s) {
  world.sticks.push(s);
  return s;
}

/** Remove a particle and every stick touching it. */
export function removeParticle(world, p) {
  p.dead = true;
  for (const s of world.sticks) {
    if (s.a === p || s.b === p) s.dead = true;
  }
}

export function nearestParticle(world, x, y, maxDist, kinds = null) {
  let best = null;
  let bestD = maxDist;
  for (const p of world.particles) {
    if (p.dead || p.fixed) continue;
    if (kinds && !kinds.includes(p.kind)) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

export function groundY(x) {
  if (x < GROUND.leftEnd || x > GROUND.rightStart) return GROUND.bankY;
  return GROUND.riverBedY;
}

function inRiver(x, y) {
  return x > GROUND.leftEnd && x < GROUND.rightStart && y > GROUND.waterY;
}

/** Circle-vs-circle collision so wheels and balls can rest on built structures.
 *  Pairs already joined by a stick are skipped: the stick, not the collision,
 *  sets their separation (a wheel bolted to a chassis sits closer than the two
 *  radii would otherwise allow). */
function collideParticles(world) {
  const ps = world.particles;
  const joined = new Set();
  for (const s of world.sticks) {
    if (s.dead) continue;
    joined.add(`${s.a.id}:${s.b.id}`);
    joined.add(`${s.b.id}:${s.a.id}`);
  }
  for (let i = 0; i < ps.length; i += 1) {
    const a = ps[i];
    if (a.dead) continue;
    for (let j = i + 1; j < ps.length; j += 1) {
      const b = ps[j];
      if (b.dead) continue;
      if (joined.has(`${a.id}:${b.id}`)) continue;
      const minD = a.radius + b.radius;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 >= minD * minD || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const push = (minD - d) / d;
      const w1 = a.invMass;
      const w2 = b.invMass;
      const sum = w1 + w2;
      if (sum === 0) continue;
      const f1 = (w1 / sum) * push;
      const f2 = (w2 / sum) * push;
      a.x -= dx * f1;
      a.y -= dy * f1;
      b.x += dx * f2;
      b.y += dy * f2;
      // Kill the approaching velocity along the contact normal, or the pair
      // bounces forever: positional correction alone adds energy each step.
      const nx = dx / d;
      const ny = dy / d;
      const rvx = (b.x - b.px) - (a.x - a.px);
      const rvy = (b.y - b.py) - (a.y - a.py);
      const rvn = rvx * nx + rvy * ny;
      if (rvn < 0) {
        const g1 = w1 / sum;
        const g2 = w2 / sum;
        a.px -= nx * rvn * g1;
        a.py -= ny * rvn * g1;
        b.px += nx * rvn * g2;
        b.py += ny * rvn * g2;
      }
    }
  }
}

function collideGround(p) {
  const gy = groundY(p.x);
  if (p.y + p.radius > gy) {
    const impact = p.y - p.py;
    p.y = gy - p.radius;
    // Friction: bleed horizontal velocity on hard contact. `keep` is the fraction
    // of speed kept per second of contact (wheels roll, everything else grips),
    // converted to this substep so the rate does not depend on the step size.
    const h = PHYSICS.dt / PHYSICS.substeps;
    const keep = Math.pow(p.kind === 'wheel' ? 0.85 : 0.4, h);
    p.px = p.x - (p.x - p.px) * keep;
    p.py = p.y;
    if (impact > 260) {
      p.world.events.push({ type: 'land', x: p.x, y: gy, power: Math.min(1, impact / 700) });
    }
  }
  if (p.x < p.radius) {
    p.x = p.radius;
  } else if (p.x > 1280 - p.radius) {
    p.x = 1280 - p.radius;
  }
  if (p.y < p.radius) {
    p.y = p.radius;
    p.py = p.y;
  }
}

function solveStick(s) {
  const { a, b } = s;
  if (a.dead || b.dead) return;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy) || 0.0001;
  const strain = (dist - s.rest) / s.rest;
  if (strain > s.breakStrain) {
    s.dead = true;
    return; // the counted-break pass below reports the snap once
  }
  // Elastic only pulls when stretched, never pushes when slack.
  if (s.type === 'elastic' && strain < 0) return;
  const diff = ((dist - s.rest) / dist) * s.stiffness;
  const w1 = a.invMass;
  const w2 = b.invMass;
  const sum = w1 + w2;
  if (sum === 0) return;
  const f1 = (w1 / sum) * diff;
  const f2 = (w2 / sum) * diff;
  a.x += dx * f1;
  a.y += dy * f1;
  b.x -= dx * f2;
  b.y -= dy * f2;
}

/**
 * One fixed step of the world. `drive` is -1, 0 or 1 (A/D keys): it pushes every
 * wheel particle sideways and spins it. `rockets` fires every rocket's thrust.
 */
export function stepWorld(world, dt, input = {}) {
  const sub = PHYSICS.substeps;
  const h = dt / sub;
  for (let s = 0; s < sub; s += 1) {
    stepOnce(world, h, input);
  }
  world.time += dt;
  // Prune the dead.
  if (world.particles.length > 0) {
    world.particles = world.particles.filter((p) => !p.dead);
    world.sticks = world.sticks.filter((s) => !s.dead);
  }
}

function stepOnce(world, h, input) {
  const g = PHYSICS.gravity;
  const quakeShake = world.quake > 0 ? world.quake : 0;
  for (const p of world.particles) {
    if (p.dead || p.fixed) continue;
    const vx = (p.x - p.px) * PHYSICS.damping;
    const vy = (p.y - p.py) * PHYSICS.damping;
    p.px = p.x;
    p.py = p.y;
    let ax = world.wind * 260;
    let ay = g - p.lift;
    if (quakeShake > 0) {
      ax += (Math.random() - 0.5) * quakeShake * 900;
      ay += (Math.random() - 0.5) * quakeShake * 300;
    }
    if (input.drive && p.kind === 'wheel') {
      ax += input.drive * 1000;
      p.spin = input.drive * 9;
    }
    if (input.rockets && p.kind === 'rocket' && p.thrust > 0) {
      ax += Math.cos(p.thrustDir) * p.thrust;
      ay += Math.sin(p.thrustDir) * p.thrust;
    }
    // Water: drag and a little buoyancy.
    p.inWater = inRiver(p.x, p.y);
    if (p.inWater) {
      ax *= 0.4;
      ay = ay * 0.45 - 60;
    }
    p.x += vx + ax * h * h;
    p.y += vy + ay * h * h;
    // Clamp wild speeds.
    const nx = p.x - p.px;
    const ny = p.y - p.py;
    const sp = Math.hypot(nx, ny);
    const max = PHYSICS.maxSpeed * h;
    if (sp > max) {
      p.x = p.px + (nx / sp) * max;
      p.y = p.py + (ny / sp) * max;
    }
    if (p.kind === 'wheel') p.angle += p.spin * h;
  }
  // Relax constraints.
  for (let i = 0; i < PHYSICS.iterations; i += 1) {
    for (const s of world.sticks) {
      if (!s.dead) solveStick(s);
    }
  }
  // Collisions with the ground and walls, plus wheel rolling.
  for (const p of world.particles) {
    if (p.dead || p.fixed) continue;
    p.world = world;
    collideGround(p);
    if (p.kind === 'wheel' && p.y + p.radius >= groundY(p.x) - 0.5) {
      // Rolling contact: spin from horizontal motion.
      p.angle += ((p.x - p.px) / Math.max(p.radius, 1)) * 0.9;
    }
    delete p.world;
  }
  collideParticles(world);
  collideParticles(world);
  // Count fresh breaks for sound / stats.
  for (const s of world.sticks) {
    if (s.dead && !s.counted) {
      s.counted = true;
      world.stats.snaps += 1;
      world.stats.snapsByType[s.type] = (world.stats.snapsByType[s.type] ?? 0) + 1;
      world.events.push({ type: 'snap', x: (s.a.x + s.b.x) / 2, y: (s.a.y + s.b.y) / 2, power: 0.8 });
    }
  }
  if (world.quake > 0) world.quake = Math.max(0, world.quake - h * 1.4);
  if (world.wind !== 0 && !input.windHeld) {
    world.wind *= Math.pow(0.4, h);
    if (Math.abs(world.wind) < 0.01) world.wind = 0;
  }
}
