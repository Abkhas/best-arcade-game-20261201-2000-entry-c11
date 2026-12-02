// VOIDSLING XII — "PHOENIX": every tuning number, colour and rule in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
//
// THE GAME IN ONE LINE: pilot the comet EMBER through a collapsing star system —
// SLINGSHOT around the planets (the closer you pass a gravity ring, the faster
// you fly and the bigger your multiplier), eat the shards, don't touch the dark.
//
// THE SECOND SYSTEM — PHOENIX (not HEAT, not NOVA, not ECHO, not a gravity well,
// not FUEL, not TIDE, not a shield): death is not the end of a run, it is a
// priced decision the run already made. PHOENIX holds one feather per run.
// Die with a feather ready and EMBER is REBORN on the spot: HULL back to 100%,
// a REBIRTH SURGE that clears every rock within 260px (+200 each), the score
// HALVED as the price, and the multiplier reset to x1. Die with no feather and
// the run is over. A feather is re-earned every 50 shards eaten, so the same
// shards that feed HULL, BURST and ORBIT LOCK are also the road back to a
// second life — every shard spent on a burst is a shard further from rebirth.
// The trade-off is visible in play, never just a bar: a big flaming feather
// in the HUD ("PHOENIX READY" gold, or "PHOENIX SPENT — 41/50" counting back
// up), the rebirth fireball itself on screen, and the game-over sheet naming
// the rebirth ("REBORN ONCE (WAVE 5) · SCORE HALVED ON REBIRTH").
//
// THE LOOK — LAVA / MOLTEN. Deep blacks, molten orange cracks, ember glow.
// Planets are molten spheres: dark basalt skins split by glowing cracks, thick
// ember rims, radial heat gradients, bloom — never flat discs, never thin
// wireframes, never pie-chart segments, never a minimalist grid. Bold through
// glow, texture and saturation: a cathedral of fire, not a schematic.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One save state, the same on all four screenshots — the run's proof. */
export const SAVE = {
  wave: 8,
  waves: 12,
  waveName: 'EMBERFALL',
  score: 58140,
  best: 61270,
  runs: 67,
  lives: 9,
  shards: 83,
  hull: 62,
  phoenixCharges: 0,
  phoenixMax: 1,
  phoenixProgress: 41,
  phoenixPerFeather: 50,
  phoenixRebornAtWave: 5,
  multiplier: 17,
  multiplierMax: 20,
  bossHp: 4,
  bossHpMax: 5,
  timerSeconds: 41,
  flaresIncoming: 2,
  flareSeconds: 8,
};

/** The ledger: seven lines that sum exactly to SAVE.score. */
export const LEDGER = [
  { label: 'SLINGSHOT CHAIN', points: 15200 },
  { label: 'STAR SHARDS', points: 11300 },
  { label: 'PHOENIX SURGE', points: 8400 },
  { label: 'WAVE CLEARS', points: 6200 },
  { label: 'BOSS DAMAGE', points: 5900 },
  { label: 'FLARE DODGES', points: 3900 },
  { label: 'ORBIT HARVESTS', points: 7240 },
];

/** Twelve named waves; each one reads differently on screen. */
export const WAVES = [
  'DRIFT',
  'SHOWER',
  'THE KING',
  'CROSSWIND',
  'ROCK STORM',
  'FLARE RUN',
  'STARFALL',
  'EMBERFALL',
  'THE KING RETURNS',
  'ECLIPSE',
  'INFERNO',
  'DAWN',
];

/** The boss: THE VOID KING, a black hole with a molten corona. */
export const BOSS = {
  name: 'THE VOID KING',
  hpMax: 5,
  phases: ['PULL', 'SPIN', 'DEVOUR'],
  phaseSeconds: { PULL: 6, SPIN: 8, DEVOUR: 4 },
  // PULL: a giant gravity well drags EMBER in — slingshot out or be eaten.
  // SPIN: a ring of debris spins around the hole — dodge the gaps.
  // DEVOUR: it drops 12 rocks at once — BURST or die.
};

/** The three molten planets, each with its own gravity ring. */
export const PLANETS = [
  { name: 'VESPER', x: 430, y: 300, radius: 86, ring: 132, tint: '#ff2a1a', core: '#ff8c1a' },
  { name: 'ORPHEUS', x: 880, y: 430, radius: 110, ring: 168, tint: '#ff6a00', core: '#ffb300' },
  { name: 'HALCYON', x: 930, y: 150, radius: 64, ring: 102, tint: '#ffc93c', core: '#ffe27a' },
];

/** The comet EMBER: steering, slingshot, hull, and the priced abilities. */
export const COMET = {
  radius: 14,
  thrust: 620,
  drag: 0.4,
  turnRate: 5.2,
  // A slingshot pass inside a gravity ring: the closer, the faster.
  slingshotBoost: 340,
  slingshotScore: 240,
  multiplierPerPass: 1,
  // HULL is the fourth vital: 1 per rock graze, 3 per rock hit, 0 = HULL BREACH.
  hullMax: 100,
  hullPerShard: 1,
  grazeDamage: 1,
  hitDamage: 3,
  // [B] BURST: spend 10 shards, clear rocks in a 3m radius. [O] ORBIT LOCK:
  // spend 5 shards, lock an orbit and harvest 20 shards next wave.
  burstCost: 10,
  burstRadius: 300,
  orbitLockCost: 5,
  orbitLockYield: 20,
};

/** PHOENIX, the second system: one feather per run, re-earned every 50 shards. */
export const PHOENIX = {
  maxCharges: 1,
  shardsPerFeather: 50,
  rebirthHull: 100,
  rebirthScoreHalved: true,
  surgeRadius: 260,
  surgePerRock: 200,
  // The price is written on the screen where the feather lives, so the player
  // prices their own death before it happens: "DIE ONCE · SCORE HALVED".
};

/** Solar flares, the second threat: long fast flame tongues, never dots. */
export const FLARE = { warningSeconds: 8, speed: 520, damage: 2 };

export const PALETTE = {
  field: '#0a0503',
  fieldDeep: '#160803',
  ember: '#ff6a00',
  emberBright: '#ff8c1a',
  gold: '#ffb300',
  flame: '#ffd54a',
  basalt: '#1a1210',
  lava: '#d42a00',
  ruby: '#ff2a1a',
  shard: '#ffc93c',
  rock: '#2a1a12',
  flare: '#ff3d00',
  panel: '#140a06',
  panelEdge: '#ffb300',
  text: '#fff3e0',
  muted: '#c98f5f',
  danger: '#ff4a1a',
};

export const FONT = '"DejaVu Serif", Georgia, serif';
export const FONT_BODY = '"DejaVu Sans", system-ui, sans-serif';

/** The cover rule, one sentence, ten seconds to learn. */
export const COVER_RULE = 'SLINGSHOT THE PLANETS — THE CLOSER, THE FASTER. EAT THE SHARDS. DON’T TOUCH THE DARK.';

/** Controls, answered in the same frame they are pressed. */
export const CONTROLS = [
  { keys: 'ARROWS / WASD', action: 'THRUST + STEER' },
  { keys: '[B] BURST', action: 'SPEND 10 SHARDS · CLEAR ROCKS' },
  { keys: '[O] ORBIT LOCK', action: 'SPEND 5 SHARDS · HARVEST 20 NEXT WAVE' },
  { keys: '[R] RESTART', action: 'INSTANT — NO MENU, NO LOAD' },
];

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'voidsling-xii.best';
