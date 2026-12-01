// input.js — keyboard + mouse state for EMBER DRIFT.
// One job: turn raw DOM events into a small, frame-ready input snapshot.

export const KEYS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
};

/** Build an Input bound to the canvas. Call poll() once per frame. */
export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, inside: false, down: false };

  function canvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(event.clientX, event.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => { mouse.inside = false; });
  canvas.addEventListener('mousedown', (event) => {
    const p = canvasPoint(event.clientX, event.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
    pressed.add('MouseClick');
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });

  /** Thrust direction for this frame: {x, y} unit-ish vector, or null. */
  function thrustVector() {
    let x = 0;
    let y = 0;
    if (KEYS.left.some((k) => held.has(k))) x -= 1;
    if (KEYS.right.some((k) => held.has(k))) x += 1;
    if (KEYS.up.some((k) => held.has(k))) y -= 1;
    if (KEYS.down.some((k) => held.has(k))) y += 1;
    if (x !== 0 || y !== 0) {
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len, fromMouse: false };
    }
    return null;
  }

  return {
    mouse,
    /** Was this code pressed since the last poll? */
    wasPressed(code) { return pressed.has(code); },
    /** Is this code held right now? */
    isHeld(code) { return held.has(code); },
    /** Snapshot for this frame; clears the pressed set. */
    poll() {
      const thrust = thrustVector();
      const click = pressed.has('MouseClick');
      const space = pressed.has('Space');
      const restart = pressed.has('KeyR');
      const pause = pressed.has('KeyP');
      const mute = pressed.has('KeyM');
      const enter = pressed.has('Enter');
      pressed.clear();
      return { thrust, click, space, restart, pause, mute, enter, mouse };
    },
  };
}
