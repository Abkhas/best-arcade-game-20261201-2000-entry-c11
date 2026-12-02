// The screenshot scenes behind ?shot=cover|pick|over|phoenix. Each one is a
// fixed scene built straight from the save state — no simulation drift, no
// autopilot luck: the same seed and the same numbers give the same frame,
// every render, so the cover freeze is byte-identical by construction.
// The four scenes are the entry's proof: live play, the pick, the game over,
// and the phoenix rebirth.

import { COVER_SEED, createWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PHOENIX, SCREEN_PICK, SCREEN_PLAY } from './render.js';

/** The four shots, in order; the first by name is the cover. */
export const SHOT_NAMES = ['cover', 'pick', 'over', 'phoenix'];

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Every scene carries the same save state: WAVE 8 EMBERFALL, SCORE 58,140,
 * BEST 61,270, RUNS 67, LIVES 5, SHARDS 83, HULL 62%, PHOENIX 0/1 (41/50),
 * x17, BOSS HP 4/5, 0:41.
 */
export function stageShot(name, world) {
  const fresh = createWorld(COVER_SEED);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
  if (name === 'pick') return { screen: SCREEN_PICK };
  if (name === 'over') {
    world.over = true;
    world.cause = 'PLANET HIT';
    return { screen: SCREEN_OVER };
  }
  if (name === 'phoenix') {
    world.rebornFlash = 1.2;
    return { screen: SCREEN_PHOENIX };
  }
  return { screen: SCREEN_PLAY };
}
