// Tumbleworks — a 2D verlet physics sandbox, built from scratch.
// config.js: the world's dimensions, physics constants and challenge targets.

export const VIEW = { width: 1280, height: 800 };

// Ground profile: a left plateau, a river gap, a right plateau with the flag.
export const GROUND = {
  leftEnd: 520, // river starts here (x)
  rightStart: 760, // river ends here (x)
  bankY: 640, // height of both banks
  riverBedY: 712, // river floor
  waterY: 668, // water surface in the river
};

export const SKYLINE_Y = 176; // Tower challenge: get a built part above this line.
export const FLAG = { x: 1150, y: GROUND.bankY }; // Rover challenge: reach this flag.

export const PHYSICS = {
  gravity: 950, // px / s^2
  dt: 1 / 60,
  substeps: 2,
  iterations: 4, // constraint relaxation passes per substep; more than this
    // over-relaxes stiff trusses and makes them writhe instead of settle
  damping: 0.999,
  airDrag: 0.9995,
  maxSpeed: 1600,
};

// Break strain: a stick snaps when stretched past rest * (1 + strain).
// Wood is springy but snaps; steel is stiff and strong; elastic stretches far.
export const MATERIAL = {
  wood: { stiffness: 0.9, breakStrain: 0.28, width: 7, color: '#b07a3e', dark: '#7d5426' },
  steel: { stiffness: 1.0, breakStrain: 0.3, width: 5, color: '#9aa7b5', dark: '#5d6b7a' },
  elastic: { stiffness: 0.25, breakStrain: 1.6, width: 3, color: '#e2574c', dark: '#a83a31' },
  rope: { stiffness: 0.7, breakStrain: 0.5, width: 3, color: '#c9b458', dark: '#8f7d33' },
};

export const TOOL = {
  BEAM: 1, BLOCK: 2, WHEEL: 3, ROCKET: 4, BALLOON: 5,
  BALL: 6, ANCHOR: 7, ELASTIC: 8, ERASE: 9,
};

export const TOOLS = [
  { id: 1, key: '1', name: 'Wood beam', hint: 'drag to build' },
  { id: 2, key: '2', name: 'Block', hint: 'click to drop' },
  { id: 3, key: '3', name: 'Wheel', hint: 'click to place' },
  { id: 4, key: '4', name: 'Rocket', hint: 'click, F to fire' },
  { id: 5, key: '5', name: 'Balloon', hint: 'click to float' },
  { id: 6, key: '6', name: 'Steel ball', hint: 'click to drop' },
  { id: 7, key: '7', name: 'Anchor', hint: 'click to pin' },
  { id: 8, key: '8', name: 'Elastic', hint: 'drag between parts' },
  { id: 9, key: '9', name: 'Erase', hint: 'click to remove' },
];

// Challenge definitions, shown in the HUD.
export const CHALLENGES = [
  { id: 'tower', name: 'Tower', goal: 'Build above the sky line' },
  { id: 'bridge', name: 'Bridge', goal: 'Span the river' },
  { id: 'rover', name: 'Rover', goal: 'Drive to the flag' },
];
