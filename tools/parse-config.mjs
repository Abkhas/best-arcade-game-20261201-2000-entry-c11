// parse-config.mjs: one job — read game/src/config.js and pull out the
// save state, the ledger and the waves, so the verifier checks the numbers
// the game itself declares instead of a second copy of them. No file output;
// the caller prints whatever it finds.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** The numbers config.js declares: SAVE, LEDGER, WAVES, BOSS, PHOENIX. */
export function parseConfig(root) {
  const text = readFileSync(join(root, 'game', 'src', 'config.js'), 'utf8');
  const num = (key) => {
    const m = text.match(new RegExp(`${key}:\\s*(\\d+)`));
    return m ? Number(m[1]) : null;
  };
  const str = (key) => {
    const m = text.match(new RegExp(`${key}:\\s*'([^']+)'`));
    return m ? m[1] : null;
  };
  const ledger = [...text.matchAll(/points: (\d+)/g)].map((m) => Number(m[1]));
  const waves = [...new Set([...text.matchAll(/'([A-Z][A-Z ]+)'/g)]
    .map((m) => m[1])
    .filter((w) => ['DRIFT', 'SHOWER', 'THE KING', 'CROSSWIND', 'ROCK STORM', 'FLARE RUN', 'STARFALL', 'EMBERFALL', 'THE KING RETURNS', 'ECLIPSE', 'INFERNO', 'DAWN'].includes(w)))];
  return {
    text,
    save: {
      wave: num('wave'),
      waves: num('waves'),
      waveName: str('waveName'),
      score: num('score'),
      best: num('best'),
      runs: num('runs'),
      lives: num('lives'),
      shards: num('shards'),
      hull: num('hull'),
      multiplier: num('multiplier'),
      bossHp: num('bossHp'),
    },
    ledger,
    ledgerSum: ledger.reduce((a, b) => a + b, 0),
    waves,
    hasBossPhases: ['PULL', 'SPIN', 'DEVOUR'].every((p) => text.includes(`'${p}'`)),
    hasPhoenix: text.includes('PHOENIX') && text.includes('maxCharges: 1') && text.includes('shardsPerFeather: 50') && text.includes('rebirthScoreHalved: true'),
  };
}
