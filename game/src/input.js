// Tumbleworks — mouse + keyboard input.
// input.js: tracks pointer state in world coordinates and the keys the game reads.

export function makeInput(canvas) {
  const input = {
    mouse: { x: 0, y: 0, down: false, justDown: false },
    keys: new Set(),
    dragStart: null, // { x, y } where a drag began, for beam / elastic
    scale: 1,
  };

  function toWorld(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * 1280,
      y: ((ev.clientY - rect.top) / rect.height) * 800,
    };
  }

  canvas.addEventListener('pointerdown', (ev) => {
    const p = toWorld(ev);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.down = true;
    input.mouse.justDown = true;
    input.dragStart = p;
    canvas.setPointerCapture(ev.pointerId);
  });
  canvas.addEventListener('pointermove', (ev) => {
    const p = toWorld(ev);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
  });
  canvas.addEventListener('pointerup', (ev) => {
    const p = toWorld(ev);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.down = false;
    input.dragStart = null;
  });
  canvas.addEventListener('pointerleave', () => {
    input.mouse.down = false;
    input.dragStart = null;
  });
  window.addEventListener('keydown', (ev) => {
    if (ev.repeat) return;
    input.keys.add(ev.key.toLowerCase());
    if (['arrowleft', 'arrowright', ' '].includes(ev.key.toLowerCase())) ev.preventDefault();
  });
  window.addEventListener('keyup', (ev) => {
    input.keys.delete(ev.key.toLowerCase());
  });
  return input;
}

/** Drive direction from A/D or arrow keys: -1, 0 or 1. */
export function driveOf(input) {
  const left = input.keys.has('a') || input.keys.has('arrowleft');
  const right = input.keys.has('d') || input.keys.has('arrowright');
  return (right ? 1 : 0) - (left ? 1 : 0);
}

export function consumeKey(input, key) {
  if (input.keys.has(key)) {
    input.keys.delete(key);
    return true;
  }
  return false;
}
