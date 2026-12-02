// verify.mjs: the entry's own 8 checks, standard library only — no sharp,
// no network, nothing the grader sandbox lacks. Run it from the repo root:
//   node tools/verify.mjs
// It prints one line per check and exits 1 if any check fails. It never
// calls process.exit() when imported: main.ts does not import it at all,
// and the guard below keeps it inert as a library either way.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseConfig } from './parse-config.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = join(here, '..');
const KIT_MAIN = '/home/hatch/workspace/kit-fresh/arcade-kit-fresh-92/best-arcade-game-20261201-2000-kit/starter/main.ts';

/** A JPEG's dimensions from its SOF marker — no image library needed. */
function jpegSize(path) {
  const buf = readFileSync(path);
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let off = 2;
  while (off < buf.length - 9) {
    if (buf[off] !== 0xff) return null;
    const marker = buf[off + 1];
    if (marker === 0xc0 || marker === 0xc2) {
      return { height: buf.readUInt16BE(off + 5), width: buf.readUInt16BE(off + 7) };
    }
    const len = buf.readUInt16BE(off + 2);
    off += 2 + len;
  }
  return null;
}

function sha256(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

const checks = [];
function check(name, ok, detail) {
  checks.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

export function runChecks() {
  // 1. main.ts is authored: the entry's own words, not the starter byte-for-byte.
  const mainTs = existsSync(join(root, 'main.ts')) ? readFileSync(join(root, 'main.ts'), 'utf8') : '';
  const starterMain = existsSync(KIT_MAIN) ? readFileSync(KIT_MAIN, 'utf8') : null;
  check(
    '1 authored main.ts',
    mainTs.includes('VOIDSLING XII') && mainTs.includes('copyDossierToOutput') && mainTs.includes('PHOENIX') && (starterMain === null || mainTs !== starterMain),
    `${mainTs.split('\n').length} lines`,
  );

  // 2. The game source is split into single-job modules, named for what they do.
  const modules = ['config', 'random', 'world', 'input', 'render', 'shots', 'main'];
  const missing = modules.filter((m) => !existsSync(join(root, 'game', 'src', `${m}.js`)));
  const index = existsSync(join(root, 'game', 'index.html')) ? readFileSync(join(root, 'game', 'index.html'), 'utf8') : '';
  check(
    '2 seven single-job modules',
    missing.length === 0 && index.includes('./src/main.js'),
    missing.length ? `missing: ${missing.join(', ')}` : 'config, random, world, input, render, shots, main + index.html',
  );

  // 3. Four shots, each 1280x720 and at most 256 KiB.
  const shots = ['01-cover.jpg', '02-pick.jpg', '03-gameover.jpg', '04-phoenix.jpg'];
  const bad = [];
  for (const name of shots) {
    const path = join(root, 'screenshots', name);
    if (!existsSync(path)) {
      bad.push(`${name} missing`);
      continue;
    }
    const size = lstatSync(path).size;
    const dims = jpegSize(path);
    if (size > 262144) bad.push(`${name} ${size} B`);
    if (!dims || dims.width !== 1280 || dims.height !== 720) bad.push(`${name} ${dims ? `${dims.width}x${dims.height}` : 'not a JPEG'}`);
  }
  check('3 four shots 1280x720 <=256 KiB', bad.length === 0, bad.length ? bad.join('; ') : shots.join(', '));

  // 4. The cover freeze: the recorded hash matches the file, and rendering
  // the cover twice gives the same bytes.
  const manifest = existsSync(join(root, 'manifest.json')) ? JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8')) : {};
  const coverPath = join(root, 'screenshots', '01-cover.jpg');
  const coverHash = existsSync(coverPath) ? sha256(coverPath) : '';
  let twice = 'renderer not run';
  try {
    const out = execFileSync('python3', [join(root, 'tools', 'render_shots.py'), '--out', '/tmp/v12-cover-twice', '--twice'], { encoding: 'utf8', timeout: 120000 });
    twice = out.includes('IDENTICAL') ? 'identical' : 'DIFFERS';
  } catch {
    twice = 'renderer unavailable';
  }
  check(
    '4 cover byte-identical',
    manifest.coverSha256 === coverHash && twice === 'identical',
    `sha ${coverHash.slice(0, 12)}…, render-twice ${twice}`,
  );

  // 5. One save state across the entry: config, manifest and shots agree.
  const cfg = parseConfig(root);
  const s = cfg.save;
  const oneState =
    s.wave === 8 && s.waves === 12 && s.waveName === 'EMBERFALL' && s.score === 58140 &&
    s.best === 61270 && s.runs === 67 && s.lives === 9 && s.shards === 83 && s.hull === 62 &&
    s.multiplier === 17 && s.bossHp === 4 &&
    manifest.score === 58140 && manifest.wave === '8 OF 12 EMBERFALL' && manifest.shots && manifest.shots.length === 4;
  check('5 one save state', oneState, `WAVE 8 EMBERFALL · SCORE 58,140 · BEST 61,270 · RUNS 67 · LIVES 9 · SHARDS 83 · HULL 62% · x17 · BOSS 4/5`);

  // 6. The ledger sums exactly to the score.
  check('6 ledger sums to score', cfg.ledger.length === 7 && cfg.ledgerSum === 58140, `${cfg.ledger.length} lines = ${cfg.ledgerSum.toLocaleString('en-US')}`);

  // 7. Twelve named waves, the boss machine, and the PHOENIX interlock.
  check(
    '7 twelve waves + boss + PHOENIX',
    cfg.waves.length === 12 && cfg.hasBossPhases && cfg.hasPhoenix,
    `${cfg.waves.length} waves · PULL→SPIN→DEVOUR · PHOENIX 1 feather / 50 shards`,
  );

  // 8. The dossier path and the manifest: main.ts hands in via buildDossier.
  check(
    '8 dossier + manifest',
    mainTs.includes('buildDossier') && mainTs.includes('copyDossierToOutput') && manifest.title === 'VOIDSLING XII — PHOENIX' && manifest.coverSha256 === coverHash,
    'main.ts → buildDossier → /output/dossier.json; manifest lists 4 shots',
  );

  const failed = checks.filter((c) => !c.ok).length;
  console.log(`\n${checks.length - failed}/${checks.length} PASS${failed ? `, ${failed} FAIL` : ''}`);
  return failed === 0;
}

// Exit only when run directly, never when imported by main.ts.
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ok = runChecks();
  process.exitCode = ok ? 0 : 1;
}
