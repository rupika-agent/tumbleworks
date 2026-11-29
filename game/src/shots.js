// Tumbleworks — staged screenshot scenes.
// shots.js: each scene plays the real physics forward from a fresh world for a
// fixed number of steps, so the frame is what the game really looks like and the
// same seed always gives the same frame. ?shot=build|collapse|rover|bridge&seed=7

import { GROUND, PHYSICS } from './config.js';
import { makeRng } from './random.js';
import { stepWorld } from './physics.js';
import {
  buildAnchor, buildBall, buildBalloon, buildBeam, buildBlock, buildRocket,
  buildWheel, demoBridge, demoRover, demoTower,
} from './world.js';

/** Deterministic decoration (clouds) from the seed. */
export function makeDecor(seed) {
  const rng = makeRng(seed * 7919 + 13);
  const clouds = [];
  for (let i = 0; i < 6; i += 1) {
    clouds.push({ x: rng() * 1280, y: 50 + rng() * 150, speed: 6 + rng() * 10 });
  }
  return { clouds };
}

function settle(world, seconds, input = {}) {
  const steps = Math.round(seconds / PHYSICS.dt);
  for (let i = 0; i < steps; i += 1) stepWorld(world, PHYSICS.dt, input);
}

/**
 * Build `world` into the named scene and return what the frame should show.
 * The caller renders one frame afterwards; nothing here draws.
 */
export function stageShot(name, world, seed = 7) {
  const rng = makeRng(seed);
  world.events.length = 0;
  if (name === 'collapse') {
    // A tall tower, then an earthquake: knock out its left footings first so
    // the whole truss folds sideways, and catch it mid-fall.
    demoTower(world, 300, 9);
    buildBall(world, 420, 120);
    buildAnchor(world, 640, 260);
    buildBalloon(world, 640, 300);
    settle(world, 1.2);
    for (const s of world.sticks) {
      if (s.dead) continue;
      const mx = (s.a.x + s.b.x) / 2;
      const my = (s.a.y + s.b.y) / 2;
      if (mx < 300 && my > 530) s.dead = true; // left footings give way
    }
    world.quake = 2;
    settle(world, 1.35);
    return { screen: 'play', caption: 'collapse' };
  }
  if (name === 'rover') {
    demoBridge(world);
    const rover = demoRover(world, 150);
    buildAnchor(world, 900, 180);
    buildBalloon(world, 900, 230);
    // Drive right; fire the rocket once for a boost while crossing the river.
    const steps = Math.round(9 / PHYSICS.dt);
    for (let i = 0; i < steps; i += 1) {
      const rockets = i > 160 && i < 190;
      for (const p of world.particles) {
        if (p.kind === 'rocket') p.thrust = rockets ? 1800 : 0;
      }
      stepWorld(world, PHYSICS.dt, { drive: 1, rockets });
      if (world.particles.some((p) => p.kind === 'wheel' && p.x > 1080)) break;
    }
    settle(world, 1.5); // let the rover land and settle by the flag
    return { screen: 'play', caption: 'rover', rover };
  }
  if (name === 'bridge') {
    demoBridge(world);
    const rover = demoRover(world, 420);
    buildAnchor(world, 1000, 200);
    buildBalloon(world, 1000, 250);
    buildBall(world, 1060, 90);
    const steps = Math.round(9 / PHYSICS.dt);
    for (let i = 0; i < steps; i += 1) {
      stepWorld(world, PHYSICS.dt, { drive: 1 });
      // Stop mid-river, wheels on the deck above the water.
      if (world.particles.some((p) => p.kind === 'wheel' && p.x > 620 && p.x < 700 && p.y < 640)) break;
    }
    settle(world, 0.4);
    return { screen: 'play', caption: 'bridge', rover };
  }
  // Default: build — a tower going up, a beam being placed, parts in motion.
  demoTower(world, 260, 5);
  buildBlock(world, 430, 300, 46, 12);
  buildBlock(world, 520, 180, 46, -8);
  buildWheel(world, 880, GROUND.bankY - 22);
  buildBeam(world, 820, GROUND.bankY - 60, 940, GROUND.bankY - 60);
  buildAnchor(world, 1060, 300);
  buildBalloon(world, 1060, 350);
  buildRocket(world, 820, 420, -70);
  buildBall(world, 150, 100);
  settle(world, 2.2);
  return { screen: 'play', caption: 'build' };
}
