// Keyboard input: thrust + steer on arrows/WASD, the priced abilities on
// single keys, instant restart on R. Every key answers in the same frame it
// is pressed — no buffering, no menu between the player and the game.

export const KEY_UP = ['ArrowUp', 'KeyW'];
export const KEY_DOWN = ['ArrowDown', 'KeyS'];
export const KEY_LEFT = ['ArrowLeft', 'KeyA'];
export const KEY_RIGHT = ['ArrowRight', 'KeyD'];
export const KEY_BURST = ['KeyB'];
export const KEY_ORBIT_LOCK = ['KeyO'];
export const KEY_RESTART = ['KeyR'];

/** A live key set: `down` holds every code currently pressed. */
export function createInput() {
  return { down: new Set(), pressed: new Set() };
}

export function press(input, code) {
  if (!input.down.has(code)) input.pressed.add(code);
  input.down.add(code);
}

export function release(input, code) {
  input.down.delete(code);
}

/** True while any of `codes` is held down. */
export function held(input, codes) {
  for (const code of codes) if (input.down.has(code)) return true;
  return false;
}

/** True only on the frame the key went down; consumed by the step. */
export function tapped(input, codes) {
  for (const code of codes) if (input.pressed.has(code)) return true;
  return false;
}

/** Clear the per-frame tap set at the end of each step. */
export function endFrame(input) {
  input.pressed.clear();
}

/** Attach the input to a window in the browser; the Node path never calls this. */
export function attachToWindow(input, target) {
  target.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    press(input, event.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
  });
  target.addEventListener('keyup', (event) => release(input, event.code));
  target.addEventListener('blur', () => input.down.clear());
}
