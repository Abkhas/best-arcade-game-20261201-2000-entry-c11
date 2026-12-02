// The renderer: one job — paint the world on a canvas, molten and bold.
// Deep black field, ember nebula, molten planets with glowing cracks and thick
// ember rims, a white-hot comet with a flame trail, gold shard diamonds, dark
// rocks split by ember cracks, a black-hole boss with a molten corona. No flat
// discs, no thin wireframes, no pie-chart segments, no minimalist grid: every
// shape carries a gradient, a glow, or a crack. The HUD is one molten skin —
// plaques with gold edges — and its anatomy is its own: score plaque top-left,
// the boss as a vertical strip top-right, wave bottom-left, resources
// bottom-right, the headline event big across the bottom-centre.

import { BOSS, COMET, FIELD, FONT, FONT_BODY, LEDGER, PALETTE, PHOENIX, SAVE, WAVES } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PICK = 'pick';
export const SCREEN_OVER = 'over';
export const SCREEN_PHOENIX = 'phoenix';

/** A radial gradient: hot core to dark edge, the molten signature. */
function molten(ctx, x, y, radius, core, mid, edge) {
  const g = ctx.createRadialGradient(x, y, radius * 0.08, x, y, radius);
  g.addColorStop(0, core);
  g.addColorStop(0.45, mid);
  g.addColorStop(1, edge);
  return g;
}

/** A jagged crack across a planet face, bright at the centre, fading out. */
function crack(ctx, rand, cx, cy, radius, angle, length, color, width) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.shadowColor = color;
  ctx.shadowBlur = 8;
  ctx.beginPath();
  let x = cx;
  let y = cy;
  ctx.moveTo(x, y);
  let a = angle;
  let left = length;
  while (left > 0) {
    const step = Math.min(left, radius * 0.28);
    a += (rand() - 0.5) * 0.9;
    x += Math.cos(a) * step;
    y += Math.sin(a) * step;
    ctx.lineTo(x, y);
    left -= step;
  }
  ctx.stroke();
  ctx.restore();
}

/** One molten planet: basalt skin, heat gradient, cracks, thick ember rim. */
function drawPlanet(ctx, p, rand) {
  // Bloom: a soft ember halo behind the disc.
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = p.tint;
  ctx.shadowColor = p.tint;
  ctx.shadowBlur = 42;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius + 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Body: hot core cooling to a dark basalt edge.
  ctx.save();
  ctx.fillStyle = molten(ctx, p.x, p.y, p.radius, p.core, p.tint, '#160b06');
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.clip();
  // Basalt patches: darker cooled skin over the heat.
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = '#160b06';
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.ellipse(p.x + (rand() - 0.5) * p.radius, p.y + (rand() - 0.5) * p.radius, p.radius * 0.42, p.radius * 0.26, rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Cracks: bright molten seams splitting the skin.
  for (let i = 0; i < 6; i += 1) {
    crack(ctx, rand, p.x + (rand() - 0.5) * p.radius * 0.5, p.y + (rand() - 0.5) * p.radius * 0.5, p.radius, rand() * Math.PI * 2, p.radius * 0.9, i % 2 ? '#ffd54a' : '#ff6a00', 2.5);
  }
  ctx.restore();
  // Rim: a thick ember edge, the line the eye follows.
  ctx.save();
  ctx.strokeStyle = p.core;
  ctx.lineWidth = 6;
  ctx.shadowColor = p.core;
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius - 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // Gravity ring: a dashed ember circle, the slingshot line.
  ctx.save();
  ctx.strokeStyle = p.tint;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 3;
  ctx.setLineDash([16, 12]);
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.ring, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // The planet's name, set into its own ring.
  ctx.save();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 20px ${FONT_BODY}`;
  ctx.textAlign = 'center';
  ctx.fillText(p.name, p.x, p.y - p.ring - 10);
  ctx.restore();
}

/** The comet: a white-hot core, a flame trail, a multiplier written on it. */
function drawComet(ctx, comet, multiplier) {
  ctx.save();
  // Flame trail: shrinking embers back along the velocity.
  const speed = Math.hypot(comet.vx, comet.vy) || 1;
  const tx = -comet.vx / speed;
  const ty = -comet.vy / speed;
  for (let i = 0; i < 18; i += 1) {
    const t = i / 18;
    const x = comet.x + tx * (i * 11) + Math.sin(i * 1.3) * 4;
    const y = comet.y + ty * (i * 11) + Math.cos(i * 1.1) * 4;
    ctx.globalAlpha = (1 - t) * 0.85;
    ctx.fillStyle = i < 4 ? '#fff3d6' : i < 10 ? '#ffd54a' : '#ff6a00';
    ctx.beginPath();
    ctx.arc(x, y, 13 * (1 - t) + 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Core: white-hot, blooming.
  ctx.fillStyle = '#fff8e6';
  ctx.shadowColor = '#ffb300';
  ctx.shadowBlur = 30;
  ctx.beginPath();
  ctx.arc(comet.x, comet.y, COMET.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ff6a00';
  ctx.beginPath();
  ctx.arc(comet.x, comet.y, COMET.radius * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // The multiplier rides on the comet's tail, where the eye already is.
  ctx.save();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 26px ${FONT_BODY}`;
  ctx.textAlign = 'left';
  ctx.shadowColor = '#000';
  ctx.shadowBlur = 6;
  ctx.fillText(`×${multiplier}`, comet.x + 26, comet.y + 34);
  ctx.restore();
}

/** A gold shard diamond, catching the light. */
function drawShard(ctx, s) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.spin);
  ctx.fillStyle = PALETTE.shard;
  ctx.shadowColor = PALETTE.shard;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(0, -s.size);
  ctx.lineTo(s.size * 0.7, 0);
  ctx.lineTo(0, s.size);
  ctx.lineTo(-s.size * 0.7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A dark rock, split by one ember crack. */
function drawRock(ctx, r) {
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.rotate(r.rot);
  ctx.fillStyle = PALETTE.rock;
  ctx.strokeStyle = '#4a2415';
  ctx.lineWidth = 2;
  ctx.beginPath();
  r.verts.forEach((v, i) => {
    const x = Math.cos(v.a) * v.r;
    const y = Math.sin(v.a) * v.r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#ff6a00';
  ctx.lineWidth = 2;
  ctx.shadowColor = '#ff6a00';
  ctx.shadowBlur = 6;
  ctx.beginPath();
  ctx.moveTo(-12, -4);
  ctx.lineTo(-2, 2);
  ctx.lineTo(8, -6);
  ctx.stroke();
  ctx.restore();
}

/** The boss: a black disc with a molten corona, the hole that eats light. */
function drawBoss(ctx, boss) {
  ctx.save();
  ctx.fillStyle = '#000';
  ctx.shadowColor = '#ff6a00';
  ctx.shadowBlur = 34;
  ctx.beginPath();
  ctx.arc(boss.x, boss.y, boss.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = PALETTE.ember;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(boss.x, boss.y, boss.radius + 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(boss.x, boss.y, boss.radius + 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 17px ${FONT_BODY}`;
  ctx.textAlign = 'center';
  ctx.fillText(`HP ${boss.hp}/5`, boss.x, boss.y + boss.radius + 32);
  ctx.restore();
}

/** A solar flare: a long fast flame tongue, never a dot. */
function drawFlare(ctx, f) {
  if (!f.active) return;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(f.angle);
  const g = ctx.createLinearGradient(0, 0, f.length, 0);
  g.addColorStop(0, '#fff3d6');
  g.addColorStop(0.4, '#ff6a00');
  g.addColorStop(1, 'rgba(212,42,0,0)');
  ctx.fillStyle = g;
  ctx.shadowColor = '#ff3d00';
  ctx.shadowBlur = 22;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(f.length, 0);
  ctx.lineTo(0, 16);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A molten plaque: dark fill, gold edge, the HUD's one skin. */
function plaque(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,10,6,0.88)';
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** Small caps label, gold on dark. */
function label(ctx, text, x, y, size, color, align) {
  ctx.save();
  ctx.fillStyle = color || PALETTE.gold;
  ctx.font = `700 ${size}px ${FONT_BODY}`;
  ctx.textAlign = align || 'left';
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** The whole HUD, in its own anatomy: score plaque top-left, the boss as a
 * vertical strip top-right, wave bottom-left, resources bottom-right, and
 * the headline event big across the bottom-centre. */
export function drawHud(ctx, world) {
  // Score plaque, top-left: label, big number, best/runs — no overlaps.
  plaque(ctx, 24, 20, 300, 132);
  label(ctx, 'SCORE', 44, 52, 17, PALETTE.muted);
  ctx.save();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 44px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(world.score.toLocaleString('en-US'), 44, 100);
  ctx.restore();
  label(ctx, `BEST ${world.best.toLocaleString('en-US')} · RUNS ${world.runs}`, 44, 128, 16, PALETTE.text);

  // Boss strip, top-right and vertical: title, pips, next, HP, controls.
  plaque(ctx, 1010, 20, 246, 176);
  label(ctx, BOSS.name, 1133, 52, 18, PALETTE.text, 'center');
  for (let i = 0; i < BOSS.hpMax; i += 1) {
    ctx.save();
    ctx.fillStyle = i < world.boss.hp ? PALETTE.ember : '#3a1c10';
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(1062 + i * 30, 82, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  label(ctx, `NEXT: ${world.boss.phase}`, 1133, 116, 17, PALETTE.flame, 'center');
  label(ctx, `HP ${world.boss.hp}/5`, 1133, 146, 16, PALETTE.text, 'center');
  label(ctx, '[B] BURST 10 · [O] LOCK 5', 1133, 170, 15, PALETTE.muted, 'center');

  // Wave plaque, bottom-left: wave, timer, flare warning — no overlaps.
  plaque(ctx, 24, 596, 330, 100);
  label(ctx, `WAVE ${world.wave.index} OF ${WAVES.length} · ${world.wave.name}`, 44, 622, 18, PALETTE.text);
  ctx.save();
  ctx.fillStyle = PALETTE.flame;
  ctx.font = `700 27px ${FONT_BODY}`;
  ctx.fillText(`0:${String(Math.max(Math.ceil(world.wave.timer), 0)).padStart(2, '0')} — WAVE ENDS`, 44, 676);
  ctx.restore();
  label(ctx, `FLARES · ${SAVE.flaresIncoming} INCOMING · ${SAVE.flareSeconds}s`, 44, 690, 15, PALETTE.danger);

  // Resource cluster, bottom-right: hull label, then the bar, then lives,
  // then the feather — each on its own row.
  plaque(ctx, 920, 576, 336, 124);
  label(ctx, `HULL ${world.comet.hull}%`, 940, 616, 18, PALETTE.text);
  ctx.save();
  ctx.fillStyle = '#3a1c10';
  ctx.fillRect(940, 620, 150, 14);
  const hg = ctx.createLinearGradient(940, 0, 1090, 0);
  hg.addColorStop(0, '#ff6a00');
  hg.addColorStop(1, '#ffd54a');
  ctx.fillStyle = hg;
  ctx.fillRect(940, 620, Math.round(150 * (world.comet.hull / 100)), 14);
  ctx.restore();
  label(ctx, `SHARDS ${world.shardsEaten}`, 1110, 646, 18, PALETTE.shard);
  label(ctx, `LIVES ×${world.lives}`, 940, 672, 18, PALETTE.text);
  const px = world.phoenix;
  const feather = px.charges > 0 ? 'PHOENIX READY' : `PHOENIX SPENT — ${px.progress}/${px.perFeather}`;
  label(ctx, feather, 940, 696, 16, px.charges > 0 ? PALETTE.gold : PALETTE.muted);

  // The headline event, big across the bottom-centre: the game's voice.
  ctx.save();
  ctx.font = `700 54px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.shadowColor = '#ff6a00';
  ctx.shadowBlur = 26;
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`SLINGSHOT! ×${world.multiplier}`, 640, 668);
  ctx.restore();
  ctx.save();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 16px ${FONT_BODY}`;
  ctx.textAlign = 'center';
  ctx.fillText('[B] BURST 10 · [O] ORBIT LOCK 5 · [R] RESTART', 640, 694);
  ctx.restore();
}

/** The ember field: black ground, ember nebula, starfield. */
export function drawField(ctx, rand) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, '#160803');
  g.addColorStop(0.55, PALETTE.field);
  g.addColorStop(1, '#0a0503');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Nebula: big soft ember clouds, blurred by their own size.
  ctx.save();
  ctx.globalAlpha = 0.16;
  const clouds = [
    { x: 220, y: 150, r: 260, c: '#ff5a00' },
    { x: 1050, y: 520, r: 300, c: '#c81e00' },
    { x: 640, y: 640, r: 240, c: '#ffb300' },
    { x: 1150, y: 120, r: 200, c: '#3a0a2e' },
  ];
  for (const cl of clouds) {
    const cg = ctx.createRadialGradient(cl.x, cl.y, 0, cl.x, cl.y, cl.r);
    cg.addColorStop(0, cl.c);
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cg;
    ctx.fillRect(cl.x - cl.r, cl.y - cl.r, cl.r * 2, cl.r * 2);
  }
  ctx.restore();
  // Starfield: small hot points, some with a cross sparkle.
  for (let i = 0; i < 240; i += 1) {
    const x = rand() * FIELD.width;
    const y = rand() * FIELD.height;
    const s = rand();
    ctx.fillStyle = s > 0.9 ? '#ffd54a' : s > 0.7 ? '#ffb300' : '#fff3e0';
    ctx.globalAlpha = 0.35 + rand() * 0.6;
    ctx.fillRect(x, y, s > 0.92 ? 3 : 2, s > 0.92 ? 3 : 2);
  }
  ctx.globalAlpha = 1;
}

/** Paint the whole play scene: field, planets, boss, shards, rocks, flares,
 * comet, then the HUD. Pure in the world state: the same state, same frame. */
export function drawPlay(ctx, world, rand) {
  drawField(ctx, rand);
  for (const p of world.planets) drawPlanet(ctx, p, rand);
  drawBoss(ctx, world.boss);
  for (const s of world.shards) if (!s.taken) drawShard(ctx, s);
  for (const r of world.rocks) drawRock(ctx, r);
  for (const f of world.flares) drawFlare(ctx, f);
  drawComet(ctx, world.comet, world.multiplier);
  if (world.rebornFlash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(world.rebornFlash, 0.6);
    ctx.fillStyle = '#ffb300';
    ctx.beginPath();
    ctx.arc(world.comet.x, world.comet.y, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  drawHud(ctx, world);
}

/** The pick screen: the wave cleared, three cards, one choice. */
export function drawPick(ctx, world) {
  drawPlay(ctx, world, mulberryLike());
  ctx.save();
  ctx.fillStyle = 'rgba(5,2,1,0.63)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.restore();
  ctx.save();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 52px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.shadowColor = '#ff6a00';
  ctx.shadowBlur = 24;
  ctx.fillText(`WAVE ${world.wave.index} CLEARED — PICK 1 OF 3`, 640, 120);
  ctx.restore();
  const cards = [
    { name: 'WIDER SLINGSHOT', effect: '+25% ring radius · slingshot +4', bonus: 'SET BONUS: CHAIN ×2' },
    { name: '+1 PHOENIX FEATHER', effect: 'carry a second life into the dark', bonus: 'SET BONUS: REBIRTH +100 HULL' },
    { name: 'MOLTEN HULL', effect: '+25 max hull · repair 30 now', bonus: 'SET BONUS: GRAZE-FREE' },
  ];
  cards.forEach((card, i) => {
    const x = 190 + i * 310;
    plaque(ctx, x, 190, 270, 240);
    ctx.save();
    ctx.fillStyle = PALETTE.ember;
    ctx.fillRect(x, 190, 270, 8);
    ctx.restore();
    label(ctx, card.name, x + 135, 250, 22, PALETTE.text, 'center');
    ctx.save();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 17px ${FONT_BODY}`;
    ctx.textAlign = 'center';
    wrapText(ctx, card.effect, x + 135, 300, 230, 24);
    ctx.restore();
    label(ctx, card.bonus, x + 135, 392, 15, PALETTE.flame, 'center');
  });
  ctx.save();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 30px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('TAKE IT', 640, 510);
  ctx.restore();
  label(ctx, `WAVE ${world.wave.index} · SCORE ${world.score.toLocaleString('en-US')} · BEST ${world.best.toLocaleString('en-US')} · SHARDS ${world.shardsEaten} · HULL ${world.comet.hull}%`, 640, 580, 18, PALETTE.text, 'center');
}

/** The game-over sheet: the cause, the final score, the seven-line proof. */
export function drawOver(ctx, world) {
  drawPlay(ctx, world, mulberryLike());
  ctx.save();
  ctx.fillStyle = 'rgba(5,2,1,0.78)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.restore();
  ctx.save();
  ctx.fillStyle = PALETTE.danger;
  ctx.font = `700 72px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.shadowColor = '#ff3d00';
  ctx.shadowBlur = 30;
  ctx.fillText('GAME OVER', 640, 130);
  ctx.restore();
  label(ctx, `— ${world.cause || 'PLANET HIT'} —`, 640, 172, 24, PALETTE.text, 'center');
  label(ctx, 'FINAL SCORE', 640, 226, 20, PALETTE.muted, 'center');
  ctx.save();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 84px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(world.score.toLocaleString('en-US'), 640, 300);
  ctx.restore();
  LEDGER.forEach((line, i) => {
    const y = 366 + i * 30;
    label(ctx, line.label, 400, y, 19, PALETTE.text);
    label(ctx, line.points.toLocaleString('en-US'), 880, y, 19, PALETTE.gold, 'right');
  });
  label(ctx, `REBORN ONCE (WAVE ${SAVE.phoenixRebornAtWave}) · SCORE HALVED ON REBIRTH`, 640, 596, 18, PALETTE.flame, 'center');
  label(ctx, `BOSS ALIVE: THE VOID KING · HP ${world.boss.hp}/5 · MAX CHAIN ×${world.multiplier}`, 640, 626, 18, PALETTE.text, 'center');
  label(ctx, 'PRESS R — INSTANT RESTART', 640, 668, 20, PALETTE.gold, 'center');
}

/** The phoenix moment: the rebirth fireball, the price written beside it. */
export function drawPhoenix(ctx, world) {
  drawField(ctx, mulberryLike());
  for (const p of world.planets) drawPlanet(ctx, p, mulberryLike());
  drawBoss(ctx, world.boss);
  // The fireball: white core, gold middle, red edge, blooming over the field.
  const cx = 640;
  const cy = 360;
  ctx.save();
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 210);
  g.addColorStop(0, '#fff8e6');
  g.addColorStop(0.25, '#ffd54a');
  g.addColorStop(0.55, '#ff6a00');
  g.addColorStop(0.85, 'rgba(212,42,0,0.55)');
  g.addColorStop(1, 'rgba(212,42,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, 210, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Shattered rocks flying out of the surge, embers still on them.
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + 0.3;
    const d = 225 + (i % 3) * 30;
    drawRock(ctx, {
      x: cx + Math.cos(a) * d,
      y: cy + Math.sin(a) * d,
      verts: [{ a: 0, r: 18 }, { a: 1.2, r: 22 }, { a: 2.4, r: 17 }, { a: 3.6, r: 21 }, { a: 4.8, r: 18 }],
      rot: a,
    });
  }
  drawComet(ctx, { ...world.comet, x: cx, y: cy, vx: 0, vy: -120, thrusting: true }, 1);
  ctx.save();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 68px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.shadowColor = '#ff6a00';
  ctx.shadowBlur = 30;
  ctx.fillText('PHOENIX REBORN!', 640, 110);
  ctx.restore();
  label(ctx, 'SCORE HALVED — HULL RESTORED', 640, 580, 24, PALETTE.text, 'center');
  label(ctx, 'SURGE +8,400 · 6 ROCKS CLEARED', 640, 616, 22, PALETTE.flame, 'center');
  label(ctx, 'PHOENIX 0/1 · NEXT FEATHER 41/50', 640, 652, 20, PALETTE.muted, 'center');
  label(ctx, 'DIE ONCE · SCORE HALVED — THAT WAS THE PRICE, AND IT WAS WORTH IT', 640, 688, 17, PALETTE.text, 'center');
}

/** A deterministic stand-in random for overlays: fixed seed, same frame. */
function mulberryLike() {
  let a = 58140;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Centre-wrapped text, for card effects. */
function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, yy);
}
