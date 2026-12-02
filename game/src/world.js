// The world: one job — step the simulation forward and say what happened.
// The comet, the three molten planets and their gravity rings, shards, rocks,
// flares, the boss machine, the wave clock, and PHOENIX. No drawing here;
// render.js reads this state and paints it.

import { BOSS, COMET, FIELD, FLARE, PHOENIX, PLANETS, SAVE, WAVES } from './config.js';
import { int, mulberry32, range } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_SLINGSHOT = 1;
export const EVENT_SHARD = 2;
export const EVENT_BURST = 4;
export const EVENT_ORBIT_LOCK = 8;
export const EVENT_REBORN = 16;
export const EVENT_OVER = 32;

export const CAUSE_PLANET = 'PLANET HIT';
export const CAUSE_HULL = 'HULL BREACH';
export const CAUSE_DEVOURED = 'DEVOURED';

/** The cover's frozen world: WAVE 8 EMBERFALL at the save state, mid-slingshot. */
export const COVER_SEED = 58140;

/** Build a fresh world from a seed. The cover scene uses COVER_SEED. */
export function createWorld(seed) {
  const rand = mulberry32(seed);
  const world = {
    seed,
    rand,
    time: 0,
    // The comet, mid-slingshot off VESPER on the cover: close to the ring,
    // fast, nose down the curve, flame trail behind it.
    comet: { x: 560, y: 208, vx: 260, vy: 190, angle: 0.64, hull: SAVE.hull, thrusting: true },
    planets: PLANETS.map((p) => ({ ...p })),
    shards: [],
    rocks: [],
    flares: [],
    boss: { hp: SAVE.bossHp, phase: 'PULL', phaseTime: 2.5, x: 640, y: 105, radius: 50 },
    wave: { index: SAVE.wave, name: SAVE.waveName, timer: SAVE.timerSeconds },
    score: SAVE.score,
    best: SAVE.best,
    runs: SAVE.runs,
    lives: SAVE.lives,
    shardsEaten: SAVE.shards,
    multiplier: SAVE.multiplier,
    chain: 0,
    phoenix: {
      charges: SAVE.phoenixCharges,
      max: SAVE.phoenixMax,
      progress: SAVE.phoenixProgress,
      perFeather: SAVE.phoenixPerFeather,
      rebornAtWave: SAVE.phoenixRebornAtWave,
      reborn: SAVE.phoenixCharges === 0,
    },
    burstReady: Math.floor(SAVE.shards / COMET.burstCost),
    orbitLocked: 1,
    cause: null,
    over: false,
    rebornFlash: 0,
  };
  scatterField(world);
  return world;
}

/** Deal the field from the world's own seeded random: shards, rocks, flares. */
function scatterField(world) {
  const { rand } = world;
  for (let i = 0; i < 22; i += 1) {
    world.shards.push({
      x: range(rand, 60, FIELD.width - 60),
      y: range(rand, 90, FIELD.height - 90),
      size: range(rand, 7, 11),
      spin: range(rand, 0, Math.PI * 2),
      taken: false,
    });
  }
  for (let i = 0; i < 9; i += 1) {
    const sides = int(rand, 5, 7);
    const verts = [];
    for (let s = 0; s < sides; s += 1) {
      const a = (s / sides) * Math.PI * 2;
      verts.push({ a, r: range(rand, 16, 26) });
    }
    world.rocks.push({
      x: range(rand, 80, FIELD.width - 80),
      y: range(rand, 130, FIELD.height - 80),
      verts,
      rot: range(rand, 0, Math.PI * 2),
      spin: range(rand, -0.4, 0.4),
      vx: range(rand, -24, 24),
      vy: range(rand, -14, 14),
    });
  }
  for (let i = 0; i < 2; i += 1) {
    world.flares.push({
      x: -40,
      y: range(rand, 200, 520),
      angle: range(rand, -0.3, 0.3),
      speed: FLARE.speed,
      length: range(rand, 180, 260),
      countdown: FLARE.warningSeconds,
      active: false,
    });
  }
}

/** Reset the world to its seed — R restarts instantly, no menu, no load. */
export function resetWorld(world) {
  const fresh = createWorld(world.seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
}

/** Distance between two points. */
function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/**
 * One fixed step. Returns an event bitmask: slingshot, shard, burst, orbit
 * lock, reborn, over. Death goes through PHOENIX first: a feather ready
 * means rebirth (score halved, hull restored, surge clears the rocks);
 * no feather means the run is over and the cause is named on the sheet.
 */
export function stepWorld(world, input, dt) {
  if (world.over) return EVENT_NONE;
  let events = EVENT_NONE;
  const c = world.comet;
  world.time += dt;

  // Steering: thrust along the nose, drag always pulling back.
  const turning = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  c.angle += turning * 5.2 * dt;
  if (input.thrust) {
    c.vx += Math.cos(c.angle) * COMET.thrust * dt;
    c.vy += Math.sin(c.angle) * COMET.thrust * dt;
    c.thrusting = true;
  } else {
    c.thrusting = false;
  }
  c.vx *= 1 - COMET.drag * dt;
  c.vy *= 1 - COMET.drag * dt;

  // Gravity: every planet pulls, and a pass inside a gravity ring is a
  // slingshot — closer means faster and a bigger multiplier, up to x20.
  for (const p of world.planets) {
    const d = dist(c.x, c.y, p.x, p.y);
    if (d < p.radius + 6) return killWorld(world, CAUSE_PLANET);
    const pull = 26000 / Math.max(d * d, 900);
    c.vx += ((p.x - c.x) / d) * pull * dt;
    c.vy += ((p.y - c.y) / d) * pull * dt;
    if (d < p.ring && !p.slingshotDone) {
      p.slingshotDone = true;
      world.multiplier = Math.min(world.multiplier + COMET.multiplierPerPass, 20);
      world.chain += 1;
      const gain = COMET.slingshotScore * world.multiplier;
      world.score += gain;
      c.vx += (c.vx / Math.hypot(c.vx, c.vy)) * COMET.slingshotBoost * dt * 60;
      c.vy += (c.vy / Math.hypot(c.vx, c.vy)) * COMET.slingshotBoost * dt * 60;
      events |= EVENT_SLINGSHOT;
    }
    if (d > p.ring + 60) p.slingshotDone = false;
  }

  c.x += c.vx * dt;
  c.y += c.vy * dt;
  if (c.x < 0 || c.x > FIELD.width || c.y < 0 || c.y > FIELD.height) {
    c.x = Math.min(Math.max(c.x, 0), FIELD.width);
    c.y = Math.min(Math.max(c.y, 0), FIELD.height);
    return killWorld(world, CAUSE_PLANET);
  }

  // Shards: score, +1 HULL each, and progress toward the next feather.
  for (const s of world.shards) {
    if (s.taken) continue;
    s.spin += dt * 2;
    if (dist(c.x, c.y, s.x, s.y) < COMET.radius + s.size + 6) {
      s.taken = true;
      world.shardsEaten += 1;
      world.score += 10 * world.multiplier;
      c.hull = Math.min(c.hull + COMET.hullPerShard, COMET.hullMax);
      world.phoenix.progress += 1;
      if (world.phoenix.progress >= world.phoenix.perFeather) {
        world.phoenix.progress -= world.phoenix.perFeather;
        if (world.phoenix.charges < world.phoenix.max) world.phoenix.charges += 1;
      }
      events |= EVENT_SHARD;
    }
  }

  // Rocks drift and spin; a graze costs 1 HULL, a hit costs 3, 0 is breach.
  for (const r of world.rocks) {
    r.x += r.vx * dt;
    r.y += r.vy * dt;
    r.rot += r.spin * dt;
    if (r.x < 40 || r.x > FIELD.width - 40) r.vx *= -1;
    if (r.y < 90 || r.y > FIELD.height - 40) r.vy *= -1;
    const d = dist(c.x, c.y, r.x, r.y);
    if (d < COMET.radius + 24) {
      c.hull -= COMET.hitDamage;
      r.vx *= -1;
      r.vy *= -1;
      if (c.hull <= 0) return killWorld(world, CAUSE_HULL);
    } else if (d < COMET.radius + 34) {
      c.hull -= COMET.grazeDamage * dt;
      if (c.hull <= 0) return killWorld(world, CAUSE_HULL);
    }
  }

  // Flares: warned 8s out, then a fast flame tongue crosses the field.
  for (const f of world.flares) {
    if (f.countdown > 0) {
      f.countdown -= dt;
      if (f.countdown <= 0) f.active = true;
    } else if (f.active) {
      f.x += Math.cos(f.angle) * f.speed * dt;
      f.y += Math.sin(f.angle) * f.speed * dt;
      if (Math.abs(c.x - f.x) < 26 && Math.abs(c.y - f.y) < 60) {
        c.hull -= FLARE.damage;
        if (c.hull <= 0) return killWorld(world, CAUSE_HULL);
      }
      if (f.x > FIELD.width + 300) {
        f.x = -40;
        f.active = false;
        f.countdown = FLARE.warningSeconds;
      }
    }
  }

  // The boss machine: PULL drags EMBER in, SPIN throws a debris ring,
  // DEVOUR drops 12 rocks at once. HP falls only on slingshot passes.
  const boss = world.boss;
  boss.phaseTime -= dt;
  if (boss.phaseTime <= 0) {
    const next = BOSS.phases[(BOSS.phases.indexOf(boss.phase) + 1) % BOSS.phases.length];
    boss.phase = next;
    boss.phaseTime = BOSS.phaseSeconds[next];
    if (next === 'DEVOUR') {
      for (let i = 0; i < 12; i += 1) {
        world.rocks.push({
          x: boss.x + (world.rand() - 0.5) * 300,
          y: boss.y + 60 + world.rand() * 80,
          verts: [{ a: 0, r: 18 }, { a: 1.2, r: 22 }, { a: 2.4, r: 17 }, { a: 3.6, r: 21 }, { a: 4.8, r: 18 }],
          rot: 0,
          spin: 0.3,
          vx: (world.rand() - 0.5) * 40,
          vy: 30 + world.rand() * 30,
        });
      }
    }
  }
  if (boss.phase === 'PULL') {
    const d = dist(c.x, c.y, boss.x, boss.y);
    const pull = 18000 / Math.max(d * d, 1200);
    c.vx += ((boss.x - c.x) / d) * pull * dt;
    c.vy += ((boss.y - c.y) / d) * pull * dt;
    if (d < boss.radius) return killWorld(world, CAUSE_DEVOURED);
  }

  // The wave clock: when it hits zero the wave clears and the player picks.
  world.wave.timer -= dt;
  if (world.wave.timer <= 0) {
    world.wave.index = Math.min(world.wave.index + 1, WAVES.length);
    world.wave.name = WAVES[world.wave.index - 1];
    world.wave.timer = 45;
    world.score += 6200 / 10;
  }

  // Priced abilities, spent from the same shard purse as everything else.
  if (input.burst && world.shardsEaten >= COMET.burstCost) {
    world.shardsEaten -= COMET.burstCost;
    world.rocks = world.rocks.filter((r) => dist(c.x, c.y, r.x, r.y) > COMET.burstRadius);
    events |= EVENT_BURST;
  }
  if (input.orbitLock && world.shardsEaten >= COMET.orbitLockCost) {
    world.shardsEaten -= COMET.orbitLockCost;
    world.orbitLocked += 1;
    events |= EVENT_ORBIT_LOCK;
  }

  if (world.rebornFlash > 0) world.rebornFlash -= dt;
  return events;
}

/**
 * Death goes through PHOENIX first. A feather ready: reborn on the spot,
 * HULL 100%, the score halved as the price, multiplier back to x1, and a
 * REBIRTH SURGE clearing every rock within 260px (+200 each). No feather:
 * the run is over and the cause is named — PLANET HIT, HULL BREACH, DEVOURED.
 */
export function killWorld(world, cause) {
  const px = world.phoenix;
  if (px.charges > 0) {
    px.charges -= 1;
    px.reborn = true;
    px.rebornAtWave = world.wave.index;
    const before = world.score;
    world.score = Math.floor(world.score / 2);
    const cleared = world.rocks.filter((r) => Math.hypot(r.x - world.comet.x, r.y - world.comet.y) <= PHOENIX.surgeRadius).length;
    world.rocks = world.rocks.filter((r) => Math.hypot(r.x - world.comet.x, r.y - world.comet.y) > PHOENIX.surgeRadius);
    world.score += cleared * PHOENIX.surgePerRock;
    world.comet.hull = PHOENIX.rebirthHull;
    world.comet.vx = 0;
    world.comet.vy = -120;
    world.multiplier = 1;
    world.chain = 0;
    world.rebornFlash = 1.2;
    world.lastRebirth = { before, after: world.score, cleared };
    return EVENT_REBORN;
  }
  world.over = true;
  world.cause = cause;
  world.lives = Math.max(world.lives - 1, 0);
  return EVENT_OVER;
}
