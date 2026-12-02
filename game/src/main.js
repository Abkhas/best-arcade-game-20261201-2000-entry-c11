// The game loop: one job — run the world at a fixed 60 steps a second and
// paint the screen it is on. Title, play, pick, game over, and the phoenix
// rebirth all live here; R restarts instantly from any of them, and ?shot=
// in the URL stages one of the four screenshot scenes instead of playing.

import { FIELD, STEP } from './config.js';
import { createWorld, resetWorld, stepWorld } from './world.js';
import { attachToWindow, createInput, endFrame, held, tapped, KEY_BURST, KEY_DOWN, KEY_LEFT, KEY_ORBIT_LOCK, KEY_RESTART, KEY_RIGHT, KEY_UP } from './input.js';
import { drawOver, drawPhoenix, drawPick, drawPlay, SCREEN_OVER, SCREEN_PHOENIX, SCREEN_PICK, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { mulberry32 } from './random.js';

const COVER_SEED = 58140;

/** Start the game on `canvas`; `shot` stages a screenshot scene instead. */
export function startGame(canvas, shot) {
  const ctx = canvas.getContext('2d');
  const world = createWorld(COVER_SEED);
  const input = createInput();
  attachToWindow(input, window);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  if (shot) {
    const staged = stageShot(shot, world);
    screen = staged.screen;
  }

  function frame(now) {
    const elapsed = Math.min((now - last) / 1000, 0.25);
    last = now;
    if (!shot) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const stepInput = {
          left: held(input, KEY_LEFT),
          right: held(input, KEY_RIGHT),
          thrust: held(input, KEY_UP) || held(input, KEY_DOWN),
          burst: tapped(input, KEY_BURST),
          orbitLock: tapped(input, KEY_ORBIT_LOCK),
        };
        stepWorld(world, stepInput, STEP);
        if (world.over) screen = SCREEN_OVER;
        else if (world.rebornFlash > 0 && screen !== SCREEN_PHOENIX) screen = SCREEN_PHOENIX;
        else if (screen === SCREEN_PHOENIX && world.rebornFlash <= 0) screen = SCREEN_PLAY;
        else if (screen === SCREEN_TITLE) screen = SCREEN_PLAY;
        endFrame(input);
        if (tapped(input, KEY_RESTART)) {
          resetWorld(world);
          screen = SCREEN_PLAY;
        }
      }
    }
    const rand = mulberry32(COVER_SEED);
    if (screen === SCREEN_OVER) drawOver(ctx, world);
    else if (screen === SCREEN_PICK) drawPick(ctx, world);
    else if (screen === SCREEN_PHOENIX) drawPhoenix(ctx, world);
    else drawPlay(ctx, world, rand);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return { world, input };
}

// Boot from the page: canvas 1280x720, ?shot=cover|pick|over|phoenix stages.
if (typeof document !== 'undefined') {
  const canvas = document.getElementById('game');
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (canvas) {
    canvas.width = FIELD.width;
    canvas.height = FIELD.height;
    startGame(canvas, shot);
  }
}
